/**
 * M1 Session tests
 *
 * Coverage:
 *
 * 1. Parallel 401 coalescing (API-client layer)
 *    Three concurrent requests all get 401. Only one /auth/refresh call is
 *    made. Every caller retries and resolves with real data.
 *
 * 2. Refresh failure – API-client layer
 *    When /auth/refresh itself returns 401, every original caller rejects
 *    with status 401 and the client's onInvalid callback is invoked.
 *
 * 3. Refresh failure – integration with real AuthContext
 *    Same scenario as (2), but the real AuthProvider is rendered so the
 *    onInvalid wiring leads to handleSessionLost running.  Verifies that
 *    the user becomes unauthenticated, the stored token is cleared, the
 *    React Query cache is emptied, and every API call still rejects.
 *
 * 4. Sign-out through the real AuthContext
 *    signOut() on the real provider clears user, status, token, and cache.
 *
 * 5. ENV guard
 *    Client module loads safely in test mode without EXPO_PUBLIC_API_BASE_URL.
 */

// ─── env (must run before any module that evaluates BASE_URL) ─────────────────
const originalEnv = process.env;
beforeAll(() => {
  process.env = {
    ...originalEnv,
    EXPO_PUBLIC_API_BASE_URL: 'http://localhost:8000',
    NODE_ENV: 'test',
  };
});
afterAll(() => {
  process.env = originalEnv;
});

// ─── expo-router (AuthProvider uses useRouter / usePathname) ─────────────────
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter:   () => ({ replace: mockReplace }),
  usePathname: () => '/(main)',
}));

// ─── expo-secure-store ───────────────────────────────────────────────────────
const store: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync:    jest.fn((k: string)         => Promise.resolve(store[k] ?? null)),
  setItemAsync:    jest.fn((k: string, v: string) => { store[k] = v; return Promise.resolve(); }),
  deleteItemAsync: jest.fn((k: string)         => { delete store[k]; return Promise.resolve(); }),
}));

// ─── expo-push (signOut calls unregisterDevice – must not block) ──────────────
// AuthContext imports this as a static import ('services/expo-push' at root).
jest.mock('../../services/expo-push', () => ({
  expoPushService: { unregisterDevice: jest.fn().mockResolvedValue(undefined) },
}));

// ─── expo-network (used by queryClient to track online state) ────────────────
jest.mock('expo-network', () => ({
  addNetworkStateListener: jest.fn(() => ({ remove: jest.fn() })),
}));

// ─── static imports (after all jest.mock() calls) ────────────────────────────
import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { _bindAuthAccess, apiGet, apiPost, apiUpload, getApiBaseUrl, startSession } from '../../services/api/client';
import { AuthProvider, useAuth } from '../../contexts/AuthContext';
import { getQueryClient } from '../../services/cache/queryClient';
import { expoPushService } from '../../services/expo-push';

// ─── helpers ──────────────────────────────────────────────────────────────────

const mockFetch = jest.fn();
(global as any).fetch = mockFetch;

function jsonResponse(body: object, status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}
const response401 = () => jsonResponse({ detail: 'token_expired' }, 401);

/** A quiet QueryClient: no retries, so test expectations fire on the first error. */
function freshQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: 0 } },
  });
}

/**
 * Wraps a hook with a fresh QueryClient AND the real AuthProvider.
 * The mocks above make both expo-router and SecureStore safe in JSDOM.
 */
function makeWrapper(qc: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={qc}>
        <AuthProvider>{children}</AuthProvider>
      </QueryClientProvider>
    );
  };
}

// ─── beforeEach ───────────────────────────────────────────────────────────────

beforeEach(() => {
  mockFetch.mockReset();
  mockReplace.mockReset();
  _bindAuthAccess(() => null);
  Object.keys(store).forEach(k => delete store[k]);
  getQueryClient().clear();
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. Parallel 401 coalescing — API-client layer
// ─────────────────────────────────────────────────────────────────────────────
describe('parallel 401 coalescing', () => {
  it('issues exactly one refresh and resolves every caller with the new token', async () => {
    const newToken = 'new-access-token';
    let refreshCallCount = 0;

    _bindAuthAccess(() => ({
      token: 'expired-token',
      refreshToken: 'valid-refresh',
      onTokens: jest.fn(),
      onInvalid: jest.fn(),
    }));

    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      const href = typeof url === 'string' ? url : '';

      if (href.includes('/auth/refresh')) {
        refreshCallCount++;
        // 10 ms delay ensures all three API calls are blocked on 401 before
        // any refresh result arrives, forcing the coalesce path.
        await new Promise<void>(r => setTimeout(r, 10));
        return jsonResponse({ access_token: newToken });
      }

      const auth =
        (init?.headers as Record<string, string> | undefined)?.['Authorization'] ?? '';

      // Retry carrying the new token → succeed with real data.
      if (auth === `Bearer ${newToken}`) {
        return jsonResponse({ path: href.replace('http://localhost:8000', ''), refreshed: true });
      }
      // Original call with expired token → 401.
      return response401();
    });

    // All three must resolve — no .catch() suppression.
    const [a, b, c] = await Promise.all([
      apiGet('/test/a', 'expired-token'),
      apiGet('/test/b', 'expired-token'),
      apiGet('/test/c', 'expired-token'),
    ]);

    // Every promise resolved with real retry data.
    expect(a).toMatchObject({ refreshed: true });
    expect(b).toMatchObject({ refreshed: true });
    expect(c).toMatchObject({ refreshed: true });

    // Exactly one /auth/refresh call despite three concurrent 401s.
    expect(refreshCallCount).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Refresh failure — API-client layer
//    Verifies the client boundary: onInvalid() is called and every caller
//    rejects.  The test in section 3 verifies what onInvalid() actually does.
// ─────────────────────────────────────────────────────────────────────────────
describe('refresh failure — API client boundary', () => {
  it('rejects every caller with status 401 and calls onInvalid', async () => {
    const onInvalid = jest.fn();

    _bindAuthAccess(() => ({
      token: 'expired-token',
      refreshToken: 'bad-refresh',
      onTokens: jest.fn(),
      onInvalid,
    }));

    mockFetch.mockImplementation(async (url: string) => {
      // Both the original API requests and the refresh attempt fail.
      return response401();
    });

    const results = await Promise.allSettled([
      apiGet('/test/a', 'expired-token'),
      apiGet('/test/b', 'expired-token'),
      apiGet('/test/c', 'expired-token'),
    ]);

    // Every call rejected — none silently succeeded.
    for (const result of results) {
      expect(result.status).toBe('rejected');
      expect((result as PromiseRejectedResult).reason).toMatchObject({ status: 401 });
    }

    // The client called onInvalid() to signal the session must be torn down.
    expect(onInvalid).toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Refresh failure — integration with real AuthContext
//
//    This test closes the gap between (2) and the real application.
//
//    The question is: does onInvalid() actually result in session invalidation?
//
//    Code path:
//      apiRequest → 401 → attemptRefreshOnce → refresh 401 → { kind:'refused' }
//      → getAuth()?.onInvalid?.()
//      → AuthContext useEffect: onInvalid: () => { handleSessionLost(); }
//      → handleSessionLost:
//            persistToken(null, null)   → clears SecureStore
//            setUser(null)              → user = null
//            setRefreshTokenState(null) → refreshToken = null
//            setStatus('unauthenticated')
//            getQueryClient().clear()   → cache emptied
//
//    This test renders the real AuthProvider so that _bindAuthAccess is wired
//    to the live handleSessionLost closure, then fires API calls that fail
//    through the full refresh-failure path.
// ─────────────────────────────────────────────────────────────────────────────
describe('refresh failure — integration with real AuthContext', () => {
  it('makes user unauthenticated, clears token + cache, and rejects all callers', async () => {
    const qc = freshQueryClient();

    // ── Step 1: Bring AuthProvider to 'authenticated' state ───────────────
    // Seed SecureStore so hydrate() finds a token and fetches /profile/me.
    store['authToken'] = 'valid-but-about-to-expire';

    // Phase A — profile fetch on mount succeeds → provider reaches 'authenticated'.
    // Phase B — after we seed the cache and fire the failing API calls, every
    //           fetch (including /auth/refresh) returns 401.
    let profileFetchCount = 0;
    mockFetch.mockImplementation(async (url: string) => {
      const href = typeof url === 'string' ? url : '';
      if (href.includes('/profile/me')) {
        profileFetchCount++;
        if (profileFetchCount === 1) {
          // Initial mount fetch → success, provider becomes authenticated.
          return jsonResponse({
            profile: { user_id: 'user-99', role: 'student', account_verified: 'active' },
            profile_complete: true,
          });
        }
        // Any subsequent /profile/me call (e.g., from a stale effect) → 401
        // so it doesn't interfere with our session-loss assertion.
        return response401();
      }
      // Everything else — API calls and /auth/refresh — returns 401.
      return response401();
    });

    const wrapper = makeWrapper(qc);
    const { result } = renderHook(() => useAuth(), { wrapper });

    // Wait for the real AuthProvider to reach 'authenticated'.
    await waitFor(() => expect(result.current.status).toBe('authenticated'), {
      timeout: 5000,
    });
    expect(result.current.user?.id).toBe('user-99');
    expect(result.current.token).not.toBeNull();

    // ── Step 2: Seed the query cache with user data ───────────────────────
    const profileKey = ['user', 'profile', 'user-99'];
    const coursesKey  = ['courses', 'my'];
    getQueryClient().setQueryData(profileKey, { id: 'user-99', name: 'Eve' });
    getQueryClient().setQueryData(coursesKey,  [{ id: 'c1', title: 'Biology' }]);
    expect(getQueryClient().getQueryData(profileKey)).toBeDefined();
    expect(getQueryClient().getQueryData(coursesKey)).toBeDefined();

    // ── Step 3: Fire API calls that will trigger refresh failure ──────────
    // At this point _bindAuthAccess is wired to the real handleSessionLost
    // (registered inside AuthProvider's useEffect after reaching 'authenticated').
    // Every fetch returns 401 — the refresh fails → onInvalid → handleSessionLost.
    const apiCallResults = await Promise.allSettled([
      apiGet('/courses', result.current.token!),
      apiGet('/profile/me', result.current.token!),
    ]);

    // ── Step 4: Wait for handleSessionLost's async state mutations ────────
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'), {
      timeout: 5000,
    });

    // ── Assertions ────────────────────────────────────────────────────────

    // User is null — session was cleared.
    expect(result.current.user).toBeNull();

    // isAuthenticated is false.
    expect(result.current.isAuthenticated).toBe(false);

    // Status is unauthenticated.
    expect(result.current.status).toBe('unauthenticated');

    // The access token is null — persistToken(null, null) ran.
    expect(result.current.token).toBeNull();

    // The global React Query cache was cleared by handleSessionLost.
    expect(getQueryClient().getQueryCache().getAll()).toHaveLength(0);

    // Every original API call rejected with status 401.
    for (const r of apiCallResults) {
      expect(r.status).toBe('rejected');
      expect((r as PromiseRejectedResult).reason).toMatchObject({ status: 401 });
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Sign-out through the real AuthContext
// ─────────────────────────────────────────────────────────────────────────────
describe('sign-out through AuthContext', () => {
  it('clears user, sets unauthenticated status, and empties the cache', async () => {
    const qc = freshQueryClient();

    // Seed SecureStore so hydrate() finds a token and fetches /profile/me.
    store['authToken'] = 'valid-access-token';

    mockFetch.mockImplementation(async (url: string) => {
      const href = typeof url === 'string' ? url : '';
      if (href.includes('/profile/me')) {
        return jsonResponse({
          profile: { user_id: 'user-123', role: 'student', account_verified: 'active' },
          profile_complete: true,
        });
      }
      return jsonResponse({}, 200);
    });

    const wrapper = makeWrapper(qc);
    const { result } = renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.status).toBe('authenticated'), {
      timeout: 5000,
    });
    expect(result.current.user).not.toBeNull();
    expect(result.current.isAuthenticated).toBe(true);

    // Seed the global singleton cache (what signOut clears).
    const profileKey = ['user', 'profile', 'user-123'];
    const coursesKey  = ['courses', 'my'];
    getQueryClient().setQueryData(profileKey, { id: 'user-123', name: 'Alice' });
    getQueryClient().setQueryData(coursesKey,  [{ id: 'c1' }]);
    expect(getQueryClient().getQueryData(profileKey)).toBeDefined();
    expect(getQueryClient().getQueryData(coursesKey)).toBeDefined();

    // Call the real signOut.
    await act(async () => { await result.current.signOut(); });

    // User is gone.
    expect(result.current.user).toBeNull();
    // isAuthenticated is false.
    expect(result.current.isAuthenticated).toBe(false);
    // Status is unauthenticated.
    expect(result.current.status).toBe('unauthenticated');
    // Token is null.
    expect(result.current.token).toBeNull();
    // Cache is empty.
    expect(getQueryClient().getQueryCache().getAll()).toHaveLength(0);
  });

  it('still signs out when the push unregister request never answers', async () => {
    (expoPushService.unregisterDevice as jest.Mock).mockReturnValueOnce(new Promise(() => {}));
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(freshQueryClient()) });

    jest.useFakeTimers();
    try {
      let done = false;
      await act(async () => {
        void result.current.signOut().then(() => { done = true; });
        await jest.advanceTimersByTimeAsync(3000);
      });
      expect(done).toBe(true);
    } finally {
      jest.useRealTimers();
    }
    expect(result.current.status).toBe('unauthenticated');
  });
});

describe('request that outlives its session', () => {
  let session: { token: string; refreshToken: string };
  const onTokens = jest.fn();
  const onInvalid = jest.fn();
  const onAccountNotActive = jest.fn();
  /** Requests the server has not answered yet, by path. */
  let waiting: Record<string, { answer: (r: Response) => void; fail: (e: Error) => void }>;
  const sent = () => mockFetch.mock.calls.map(([url]) => new URL(url).pathname);

  const signInAs = (account: string) => {
    session = { token: account, refreshToken: `refresh-${account}` };
    startSession(account);
  };

  beforeEach(() => {
    [onTokens, onInvalid, onAccountNotActive].forEach(fn => fn.mockReset());
    waiting = {};
    _bindAuthAccess(() => ({ ...session, onTokens, onInvalid, onAccountNotActive }));
    mockFetch.mockImplementation((url: string) =>
      new Promise<Response>((answer, fail) => { waiting[new URL(url).pathname] = { answer, fail }; }),
    );
    signInAs('a');
  });

  const expectAccountBUntouched = () => {
    expect(onTokens).not.toHaveBeenCalled();
    expect(onInvalid).not.toHaveBeenCalled();
    expect(onAccountNotActive).not.toHaveBeenCalled();
  };

  it.each([
    ['request', () => apiPost('/forum/posts', { title: 'from A' }, 'a')],
    ['upload', () => apiUpload('/forum/posts', new FormData(), 'a')],
  ])("is not retried as the next account (%s)", async (_name, send) => {
    const pending = send().catch(e => e);
    signInAs('b');
    waiting['/forum/posts'].answer(response401());

    expect(await pending).toMatchObject({ status: 401 });
    expect(sent()).toEqual(['/forum/posts']); // no refresh with B's token and no second POST
    expectAccountBUntouched();
  });

  it("is not retried as the next account when it starts late with the old token", async () => {
    signInAs('b');
    const pending = apiPost('/forum/posts', {}, 'a').catch(e => e);
    waiting['/forum/posts'].answer(response401());

    expect(await pending).toMatchObject({ status: 401 });
    expect(sent()).toEqual(['/forum/posts']);
    expectAccountBUntouched();
  });

  it('does not mark the next account inactive', async () => {
    const pending = apiGet('/courses', 'a').catch(e => e);
    signInAs('b');
    waiting['/courses'].answer(jsonResponse({ detail: 'account_not_active' }, 403));

    expect(await pending).toMatchObject({ status: 403 });
    expectAccountBUntouched();
  });

  it.each<[string, () => void]>([
    ['succeeds', () => waiting['/auth/refresh'].answer(jsonResponse({ access_token: 'a2', refresh_token: 'r2' }))],
    ['is rejected', () => waiting['/auth/refresh'].answer(response401())],
    ['finds the account disabled', () => waiting['/auth/refresh'].answer(jsonResponse({ detail: 'Account is disabled.' }, 403))],
    ['loses the connection', () => waiting['/auth/refresh'].fail(new Error('Network request failed'))],
  ])('leaves the next account alone when the old refresh %s', async (_name, finishRefresh) => {
    const pending = apiGet('/profile/me', 'a').catch(e => e);
    waiting['/profile/me'].answer(response401());
    await waitFor(() => expect(waiting['/auth/refresh']).toBeDefined());
    signInAs('b');
    finishRefresh();

    expect(await pending).toMatchObject({ status: 401 });
    expect(sent()).toEqual(['/profile/me', '/auth/refresh']);
    expectAccountBUntouched();
  });

  it('is not retried when the user signs out while the new tokens are being saved', async () => {
    onTokens.mockImplementation(async () => { startSession(null); });
    const pending = apiPost('/forum/posts', {}, 'a').catch(e => e);
    waiting['/forum/posts'].answer(response401());
    await waitFor(() => expect(waiting['/auth/refresh']).toBeDefined());
    waiting['/auth/refresh'].answer(jsonResponse({ access_token: 'a2' }));

    expect(await pending).toMatchObject({ status: 401 });
    expect(sent()).toEqual(['/forum/posts', '/auth/refresh']);
    expect(onInvalid).not.toHaveBeenCalled();
  });
});

describe('refresh that gets no real answer', () => {
  const noAnswer: [string, () => Promise<Response>, object][] = [
    ['the connection drops', async () => { throw new TypeError('Network request failed'); }, { message: 'No connection. Check your internet and try again.' }],
    ['the server has a problem', async () => jsonResponse({ detail: 'down' }, 503), { code: 'auth_unavailable', status: 503 }],
    ['there are too many requests', async () => jsonResponse({ detail: 'slow down' }, 429), { code: 'auth_unavailable', status: 429 }],
    ['something else answers', async () => jsonResponse('<html>Wi-Fi login</html>' as any), { code: 'auth_unavailable' }],
  ];

  it.each(noAnswer)('keeps the user signed in when %s, and works again later', async (_name, refreshAnswer, error) => {
    let online = false;
    store['authToken'] = 'old-token';
    store['refreshToken'] = 'refresh-1';
    let expired = false;
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        return online ? jsonResponse({ access_token: 'new-token', refresh_token: 'refresh-2' }) : refreshAnswer();
      }
      if (expired && (init?.headers as any).Authorization === 'Bearer old-token') return response401();
      if (url.endsWith('/profile/me')) {
        return jsonResponse({ profile: { user_id: 'u1', role: 'student', account_verified: 'active' }, profile_complete: true });
      }
      return jsonResponse({ ok: true });
    });
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(freshQueryClient()) });
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expired = true;

    let failure: unknown;
    await act(async () => { failure = await apiGet('/courses', 'old-token').catch(e => e); });
    expect(failure).toMatchObject(error);
    expect(result.current.status).toBe('authenticated');
    expect(store).toMatchObject({ authToken: 'old-token', refreshToken: 'refresh-1' });

    online = true;
    await act(async () => { expect(await apiGet('/courses', 'old-token')).toEqual({ ok: true }); });
    expect(store).toMatchObject({ authToken: 'new-token', refreshToken: 'refresh-2' });
  });
});

describe('switching accounts in the real AuthContext', () => {
  const profile = (id: string, role: string) =>
    jsonResponse({ profile: { user_id: id, role, account_verified: 'active' }, profile_complete: true });
  const loginAs = (id: string, role: string) =>
    jsonResponse({ access_token: `token-${id}`, refresh_token: `refresh-${id}`, user_id: id, role, profile_complete: true, account_status: 'active' });

  it("ignores the previous account's late replies and keeps the new account's tokens", async () => {
    let answerOldProfile!: (r: Response) => void;
    let answerOldPost!: (r: Response) => void;
    mockFetch.mockImplementation(async (url: string, init?: RequestInit) => {
      const isA = String((init?.headers as any)?.Authorization).includes('token-a');
      if (url.endsWith('/auth/login')) return String(init?.body).includes('a@') ? loginAs('a', 'admin') : loginAs('b', 'student');
      if (url.endsWith('/auth/refresh')) return jsonResponse({ access_token: 'token-b2', refresh_token: 'refresh-b2' });
      if (url.endsWith('/forum/posts')) return new Promise<Response>(r => { answerOldPost = r; });
      if (url.endsWith('/profile/me')) return isA ? new Promise<Response>(r => { answerOldProfile = r; }) : profile('b', 'student');
      return jsonResponse({});
    });
    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(freshQueryClient()) });
    await waitFor(() => expect(result.current.status).toBe('unauthenticated'));

    await act(async () => { await result.current.signIn('a@aau.edu.et', 'pw'); });
    const oldPost = apiPost('/forum/posts', {}, 'token-a').catch(e => e);
    await act(async () => { await result.current.signOut(); });
    await act(async () => { await result.current.signIn('b@aau.edu.et', 'pw'); });
    await act(async () => {
      answerOldProfile(profile('a', 'admin'));
      answerOldPost(response401());
      await oldPost;
    });

    expect(result.current.user).toMatchObject({ id: 'b', role: 'student' });
    expect(result.current.isAdmin).toBe(false);
    expect(result.current.status).toBe('authenticated');
    expect(store).toMatchObject({ authToken: 'token-b', refreshToken: 'refresh-b' });
    expect(mockFetch.mock.calls.filter(([url]) => url.endsWith('/auth/refresh'))).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. ENV guard
// ─────────────────────────────────────────────────────────────────────────────
describe('missing EXPO_PUBLIC_API_BASE_URL', () => {
  it('client module loads without throwing in test mode', () => {
    expect(typeof apiGet).toBe('function');
  });

  it('throws outside test mode when EXPO_PUBLIC_API_BASE_URL is unset', () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
    try {
      (process.env as any).NODE_ENV = 'production';
      delete process.env.EXPO_PUBLIC_API_BASE_URL;
      expect(() => getApiBaseUrl()).toThrow('EXPO_PUBLIC_API_BASE_URL is not set');
    } finally {
      (process.env as any).NODE_ENV = prevNodeEnv;
      process.env.EXPO_PUBLIC_API_BASE_URL = prevUrl;
    }
  });
});

describe('startup non-401 profile failure', () => {
  it('keeps session in initializing without looping and recovers on retryProfile()', async () => {
    const qc = freshQueryClient();
    store['authToken'] = 'valid-access-token';
    store['refreshToken'] = 'valid-refresh-token';
    let calls = 0;

    mockFetch.mockImplementation(async (url: string) => {
      if (String(url).includes('/profile/me')) {
        calls += 1;
        if (calls === 1) return jsonResponse({ detail: 'server_down' }, 500);
        return jsonResponse({
          profile: { user_id: 'user-retry', role: 'student', account_verified: 'active' },
          profile_complete: true,
        });
      }
      return jsonResponse({}, 200);
    });

    const { result } = renderHook(() => useAuth(), { wrapper: makeWrapper(qc) });

    await waitFor(() => expect(result.current.profileError).toBeTruthy());
    expect(result.current.status).toBe('initializing');
    expect(result.current.isAuthenticated).toBe(false);
    expect(calls).toBe(1);

    await act(async () => {
      await result.current.retryProfile();
    });
    await waitFor(() => expect(result.current.status).toBe('authenticated'));
    expect(result.current.profileError).toBeNull();
    expect(result.current.user?.id).toBe('user-retry');
    expect(calls).toBe(2);
  });
});
