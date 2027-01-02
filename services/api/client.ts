// Central API client using fetch for minimal footprint.
// Switch to axios only if we need interceptors with advanced cancellation or progress events.

export interface ApiErrorShape {
  code: string;
  message: string;
  status?: number;
  meta?: any;
}

export type InactiveAccountStatus = 'pending' | 'rejected' | 'disabled' | 'inactive';

export function getApiBaseUrl(): string {
  const url = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (!url || !url.trim()) {
    // During Jest tests there is no native env; allow tests to proceed.
    if (process.env.NODE_ENV === 'test') return 'http://localhost:8000';
    throw new Error(
      '[API] EXPO_PUBLIC_API_BASE_URL is not set. ' +
        'Add it to mobile_app/.env and restart with `npx expo start -c`.',
    );
  }
  return url.trim();
}

export function buildUrl(path: string) {
  if (!path.startsWith('/')) path = '/' + path;
  return getApiBaseUrl().replace(/\/$/, '') + path;
}

async function parseJSON(res: Response) {
  const text = await res.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return text; }
}

function extractDetailMessage(detail: any): string | null {
  // FastAPI validation errors come as { detail: [{ msg, loc, type, ... }, ...] }
  try {
    if (Array.isArray(detail) && detail.length) {
      const msgs = detail.map((d: any) => (typeof d?.msg === 'string' ? d.msg : JSON.stringify(d?.msg))).filter(Boolean);
      return msgs.join('\n');
    }
    if (typeof detail === 'string') return detail;
    if (detail && typeof detail === 'object') {
      // Some backends send { message }
      if (typeof (detail as any).message === 'string') return (detail as any).message;
      return JSON.stringify(detail);
    }
  } catch {}
  return null;
}

function extractRawMessage(input: any): string {
  if (!input || typeof input !== 'object') return '';
  const candidate = input?.error?.message ?? input?.message ?? input?.detail ?? '';
  if (typeof candidate === 'string') return candidate;
  return extractDetailMessage(input?.detail ?? candidate) || '';
}

function detectInactiveStatus(input: any, status?: number): InactiveAccountStatus | null {
  if (status !== 403) return null;
  const rawMessage = extractRawMessage(input);
  const lower = rawMessage.toLowerCase();
  if (lower === 'account_not_active') return 'inactive';
  if (/pending approval/i.test(rawMessage)) return 'pending';
  if (/rejected/i.test(rawMessage)) return 'rejected';
  if (/disabled/i.test(rawMessage)) return 'disabled';
  return null;
}

function normalizeError(input: any, status?: number): ApiErrorShape {
  if (input && typeof input === 'object') {
    const envelopeErr = (input as any).error;
    const code = envelopeErr?.code || (input as any).code || 'API_ERROR';
    let rawMessage: any = envelopeErr?.message || (input as any).message || (input as any).detail || '';
    if (typeof rawMessage !== 'string') {
      rawMessage = extractDetailMessage((input as any).detail ?? rawMessage) || 'Unknown error';
    }
    const trimmed = String(rawMessage || '').trim();
    const lower = trimmed.toLowerCase();

    if (lower === 'account_not_active') {
      return {
        code: 'account_not_active',
        message: 'Your account is not active.',
        status,
        meta: { rawMessage: trimmed },
      };
    }

    if (lower === 'account_graduated') {
      return {
        code: 'account_graduated',
        message: 'Your account is graduated and read-only.',
        status,
        meta: { rawMessage: trimmed },
      };
    }

    if (lower === 'event_qr_not_live') {
      return {
        code: 'event_qr_not_live',
        message: "Check-in isn't open.",
        status,
        meta: { rawMessage: trimmed },
      };
    }

    const FRIENDLY_DETAIL_CODES: Record<string, string> = {
      lock_admin_only: 'Only admins can lock or unlock forum posts.',
      batch_change_requires_admin_or_repeat: 'Your batch is locked. Submit a repeat-year request or ask an admin to change it.',
      batch_changed_since_request: "This student's batch changed after the request was submitted. Refresh and review again.",
      family_change_request_already_decided: 'This family change request has already been decided.',
      family_leave_request_already_decided: 'This leave request has already been decided.',
      already_in_target_family: 'Student is already a member of that family.',
      student_graduated: 'Graduated students cannot be assigned to a family.',
      already_in_family: 'Student already belongs to an active family.',
      cannot_change_own_account: 'You cannot change your own account. Ask another admin.',
      role_needs_active_account: 'Only a person with an active account can get another role.',
      account_not_approved_yet: 'This account was never approved. Approve it first.',
      account_already_decided: 'This account was already decided. Refresh to see it.',
      quiz_needs_points: 'A published quiz needs at least one question worth 1 point or more.',
    };
    if (FRIENDLY_DETAIL_CODES[lower]) {
      return {
        code: lower,
        message: FRIENDLY_DETAIL_CODES[lower],
        status,
        meta: { rawMessage: trimmed },
      };
    }

    const friendlyMap: Record<string, string> = {
      'invalid email or password.': 'Wrong email or password.',
      '401': 'Please sign in again.',
      '429': 'Too many requests, slow down.',
      'announcement not found': 'Announcement no longer exists.',
      'rate_limited': 'Too many actions; try again shortly.',
      'insufficient_role': 'You do not have permission to perform this action.',
    };

    if (status === 403) {
      if (!trimmed || lower === '403' || lower === 'forbidden' || lower === 'insufficient_role') {
        return {
          code,
          message: 'You do not have permission to perform this action.',
          status,
          meta: trimmed ? { rawMessage: trimmed } : undefined,
        };
      }
      return {
        code,
        message: trimmed,
        status,
        meta: { rawMessage: trimmed },
      };
    }

    const PRESERVED_DETAIL_CODES = new Set([
      'telegram_not_configured',
      'batch_year_too_old',
      'batch_year_in_future',
      'week_not_published',
      'qr_invalid',
      'qr_expired',
      'not_registered',
      'run_completed',
      'no_course_week',
      'use_course_run_registration_qr',
      'course_qr_is_for_registration',
    ]);
    if (PRESERVED_DETAIL_CODES.has(lower)) {
      return {
        code: lower,
        message: trimmed,
        status,
        meta: { rawMessage: trimmed },
      };
    }

    const friendly = (lower ? friendlyMap[lower] : undefined) || friendlyMap[code];
    const message = friendly || trimmed || 'Unknown error';
    const validationErrors = Array.isArray((input as any).detail) ? (input as any).detail : undefined;
    return { code, message, status, meta: validationErrors ? { validationErrors } : undefined };
  }
  return { code: 'API_ERROR', message: String(input || 'Unknown error'), status };
}

type AuthAccessor = () => {
  token?: string | null;
  refreshToken?: string | null;
  onTokens?: (access: string, refresh?: string) => void | Promise<void>;
  onInvalid?: () => void;
  onAccountNotActive?: (status?: InactiveAccountStatus) => void;
} | null;

let getAuth: AuthAccessor = () => null;

export function _bindAuthAccess(fn: AuthAccessor) { getAuth = fn; }

// A session runs from one sign-in to the matching sign-out. Every request belongs to the session
// it was made in: once that session is over, the request is never retried, and its errors never
// sign out or change the account that is signed in now.
let currentSession = 0;
// A screen can still hold the previous account's token, so a token keeps the session it was issued in.
const sessionByToken = new Map<string, number>();

/** Call on sign-in and when a saved session is restored (with its token), and on sign-out (with null). */
export function startSession(accessToken: string | null): void {
  currentSession += 1;
  if (accessToken) sessionByToken.set(accessToken, currentSession);
}

export function sessionOf(token?: string | null): number {
  return (token ? sessionByToken.get(token) : undefined) ?? currentSession;
}

export function isCurrentSession(session: number): boolean {
  return session === currentSession;
}

// M1: coalesce parallel 401 refreshes — when multiple inflight requests all get
// 401 at the same time, only one refresh call goes to the server; the rest
// wait for the same promise and all retry with the new access token.
// The promise belongs to one session, so another account never waits on it.
let inflightRefresh: { session: number; promise: Promise<RefreshResult> } | null = null;

type RefreshResult =
  | { kind: 'ok'; accessToken: string }
  | { kind: 'inactive'; status: InactiveAccountStatus }
  /** The user signed out or switched account while the refresh was running. */
  | { kind: 'stale' }
  /** The server refused the refresh token: the user must sign in again. */
  | { kind: 'refused' }
  /** No answer, or a server problem. It says nothing about the session, so the user stays signed in. */
  | { kind: 'unavailable'; error: unknown };

const REFRESH_REFUSED_STATUSES = new Set([400, 401, 422]);

function refreshUnavailable(status: number): RefreshResult {
  const error: ApiErrorShape = {
    code: 'auth_unavailable',
    message: 'The server is not available right now. Please try again shortly.',
    status,
  };
  return { kind: 'unavailable', error };
}

/** `fetch`, with words people understand when the server can't be reached. Still a TypeError, so reads are retried. */
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (error instanceof TypeError) throw new TypeError('No connection. Check your internet and try again.');
    throw error;
  }
}

export async function attemptRefreshOnce(session: number): Promise<RefreshResult> {
  if (!isCurrentSession(session)) return { kind: 'stale' };
  const auth = getAuth();
  if (!auth || !auth.refreshToken) return { kind: 'refused' };
  const { refreshToken } = auth;

  // M1: if a refresh is already in flight for this session, reuse its result instead
  // of sending a second refresh request to the server.
  if (inflightRefresh?.session === session) return inflightRefresh.promise;

  const promise = (async (): Promise<RefreshResult> => {
    try {
      const res = await send(buildUrl('/auth/refresh'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      const data = await parseJSON(res);
      if (!isCurrentSession(session)) return { kind: 'stale' };
      if (!res.ok) {
        if (res.status === 403) {
          const inactiveStatus = detectInactiveStatus(data, res.status) ?? 'inactive';
          try { auth.onAccountNotActive?.(inactiveStatus); } catch {}
          return { kind: 'inactive', status: inactiveStatus };
        }
        return REFRESH_REFUSED_STATUSES.has(res.status) ? { kind: 'refused' } : refreshUnavailable(res.status);
      }
      const access = data?.access_token;
      const refresh = data?.refresh_token;
      if (!access) return refreshUnavailable(502);
      sessionByToken.set(access, session);
      if (auth.onTokens) await auth.onTokens(access, refresh);
      // Saving the tokens takes a moment, and the user can sign out during it.
      return isCurrentSession(session) ? { kind: 'ok', accessToken: access } : { kind: 'stale' };
    } catch (error) {
      return isCurrentSession(session) ? { kind: 'unavailable', error } : { kind: 'stale' };
    }
  })();

  const current = { session, promise };
  inflightRefresh = current;
  try {
    return await promise;
  } finally {
    if (inflightRefresh === current) inflightRefresh = null;
  }
}

function handleAccountNotActiveIfNeeded(data: any, status: number, session: number) {
  if (status !== 403 || !isCurrentSession(session)) return;
  const rawMessage = extractRawMessage(data).toLowerCase();
  // Only trigger globally on the middleware/dependency `account_not_active` code so
  // `/auth/login` can keep handling its own specific 403 error classes.
  if (rawMessage !== 'account_not_active') return;
  try {
    const authCtx = getAuth();
    if (authCtx && typeof authCtx.onAccountNotActive === 'function') {
      authCtx.onAccountNotActive('inactive');
    }
  } catch {}
}

function notifyInvalid(session: number) {
  if (!isCurrentSession(session)) return;
  try { getAuth()?.onInvalid?.(); } catch {}
}

export async function apiRequest<T = any>(path: string, options: RequestInit & { token?: string, _retried?: boolean } = {}): Promise<T> {
  const { token, headers, _retried, ...rest } = options;
  const session = sessionOf(token);
  const h: Record<string, string> = {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
    ...(headers as any),
  };
  if (token) h['Authorization'] = `Bearer ${token}`;

  const res = await send(buildUrl(path), { ...rest, headers: h });
  // Short-circuit 204 No Content success
  if (res.status === 204) {
    return undefined as T;
  }
  const data = await parseJSON(res);
  if (!res.ok) {
    if (res.status === 401) {
      if (!_retried) {
        const refreshed = await attemptRefreshOnce(session);
        if (refreshed.kind === 'ok') {
          return apiRequest<T>(path, { ...options, token: refreshed.accessToken, _retried: true });
        }
        if (refreshed.kind === 'unavailable') throw refreshed.error;
        if (refreshed.kind === 'inactive' || refreshed.kind === 'stale') {
          throw normalizeError(data, res.status);
        }
      }
      notifyInvalid(session);
    } else {
      handleAccountNotActiveIfNeeded(data, res.status, session);
    }
    throw normalizeError(data, res.status);
  }
  return data as T;
}

export function apiGet<T = any>(path: string, token?: string) {
  return apiRequest<T>(path, { method: 'GET', token });
}

export function apiPost<T = any>(path: string, body?: any, token?: string) {
  return apiRequest<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined, token });
}

export function apiDelete<T = any>(path: string, token?: string) {
  return apiRequest<T>(path, { method: 'DELETE', token });
}

export function apiPut<T = any>(path: string, body?: any, token?: string) {
  return apiRequest<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined, token });
}

export async function apiUpload<T = any>(path: string, form: FormData, token?: string, _retried?: boolean): Promise<T> {
  const session = sessionOf(token);
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await send(buildUrl(path), { method: 'POST', headers, body: form as any });
  const data = await parseJSON(res);
  if (!res.ok) {
    if (res.status === 401) {
      if (!_retried) {
        const refreshed = await attemptRefreshOnce(session);
        if (refreshed.kind === 'ok') {
          return apiUpload<T>(path, form, refreshed.accessToken, true);
        }
        if (refreshed.kind === 'unavailable') throw refreshed.error;
        if (refreshed.kind === 'inactive' || refreshed.kind === 'stale') {
          throw normalizeError(data, res.status);
        }
      }
      notifyInvalid(session);
    } else {
      handleAccountNotActiveIfNeeded(data, res.status, session);
    }
    throw normalizeError(data, res.status);
  }
  return data as T;
}

export class APIError extends Error implements ApiErrorShape {
  code: string;
  status?: number;
  meta?: any;

  constructor(message: string, status?: number, meta?: any) {
    super(message);
    this.name = 'APIError';
    this.code = 'API_ERROR';
    this.status = status;
    this.meta = meta;
    Object.setPrototypeOf(this, APIError.prototype);
  }
}

export { normalizeError };
