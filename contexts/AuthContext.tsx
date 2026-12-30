import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { login } from '../services/auth';
import { getMyProfile } from '../services/profile';
import { _bindAuthAccess, type InactiveAccountStatus } from '../services/api/client';
import { LoginResponse, AccountStatus } from '../schemas/auth';
import { getQueryClient } from '../services/cache/queryClient';
import { expoPushService } from '../services/expo-push';

export interface User {
  id: string;
  token: string;
  role?: string;
  profileComplete: boolean;
  refreshToken?: string;
  accountStatus: AccountStatus;
}

type AuthStatus = 'initializing' | 'authenticated' | 'unauthenticated';

interface AuthContextType {
  token: string | null;
  user: User | null;
  status: AuthStatus;
  loading: boolean;
  profileError: string | null;
  retryProfile: () => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isGraduated: boolean;
  signIn: (email: string, password: string) => Promise<LoginResponse>;
  signOut: () => Promise<void>;
  markProfileComplete: () => void;
  handleSessionLost: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ─── helpers ────────────────────────────────────────────────────────────────

function readLocalStorage(key: string): string | null {
  try {
    return typeof window !== 'undefined' && 'localStorage' in window
      ? window.localStorage.getItem(key)
      : null;
  } catch {
    return null;
  }
}

function writeLocalStorage(key: string, value: string): void {
  try {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      window.localStorage.setItem(key, value);
    }
  } catch {}
}

function removeLocalStorage(key: string): void {
  try {
    if (typeof window !== 'undefined' && 'localStorage' in window) {
      window.localStorage.removeItem(key);
    }
  } catch {}
}

// ─── provider ───────────────────────────────────────────────────────────────

export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [token, setToken] = useState<string | null>(null);
  const [refreshToken, setRefreshTokenState] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('initializing');
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRetrySeq, setProfileRetrySeq] = useState(0);
  const profileAttemptedRef = useRef(false);
  const tokenRef = useRef<string | null>(token);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  // ── token persistence ──────────────────────────────────────────────────────

  const persistToken = useCallback(
    async (newAccess: string | null, newRefresh?: string | null) => {
      tokenRef.current = newAccess;
      setToken(newAccess);
      if (newRefresh !== undefined) {
        // explicit refresh token supplied (login or token-refresh response)
        setRefreshTokenState(newRefresh ?? null);
      }
      try {
        if (Platform.OS === 'web') {
          if (newAccess) {
            writeLocalStorage('authToken', newAccess);
            if (newRefresh) writeLocalStorage('refreshToken', newRefresh);
          } else {
            removeLocalStorage('authToken');
            removeLocalStorage('refreshToken');
          }
        } else {
          if (newAccess) {
            await SecureStore.setItemAsync('authToken', newAccess);
            if (newRefresh) await SecureStore.setItemAsync('refreshToken', newRefresh);
          } else {
            await SecureStore.deleteItemAsync('authToken');
            await SecureStore.deleteItemAsync('refreshToken').catch(() => {});
          }
        }
      } catch (err) {
        console.warn('[AuthContext] Token persistence failed:', err);
      }
    },
    [],
  );

  // ── hydrate both tokens on startup ────────────────────────────────────────

  const hydrate = useCallback(async () => {
    try {
      let storedAccess: string | null = null;
      let storedRefresh: string | null = null;

      if (Platform.OS === 'web') {
        storedAccess = readLocalStorage('authToken');
        storedRefresh = readLocalStorage('refreshToken');
      } else {
        storedAccess = await SecureStore.getItemAsync('authToken');
        // M1: restore refresh token so silent re-auth works after a phone restart
        storedRefresh = await SecureStore.getItemAsync('refreshToken').catch(() => null);
      }

      if (storedAccess) {
        tokenRef.current = storedAccess;
        setToken(storedAccess);
        if (storedRefresh) setRefreshTokenState(storedRefresh);
      } else {
        setStatus('unauthenticated');
      }
    } catch (e) {
      console.warn('[AuthContext] Hydration failed:', e);
      setStatus('unauthenticated');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { hydrate(); }, [hydrate]);

  // ── profile fetch after hydration ─────────────────────────────────────────

  useEffect(() => {
    const run = async () => {
      if (!token || profileLoading || profileAttemptedRef.current) return;
      if (user) {
        setStatus('authenticated');
        return;
      }
      profileAttemptedRef.current = true;
      setProfileLoading(true);
      setProfileError(null);
      try {
        const res = await getMyProfile(token);
        if (!res?.profile?.user_id) {
          // Invalid or empty profile — clear session
          await persistToken(null, null);
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        setUser({
          id: res.profile.user_id,
          token: tokenRef.current ?? token,
          role: res.profile.role || undefined,
          profileComplete: !!res.profile_complete,
          refreshToken: refreshToken ?? undefined,
          accountStatus: (res.profile.account_verified as AccountStatus) || 'active',
        });
        setProfileError(null);
        setStatus('authenticated');
      } catch (e: any) {
        if (e?.status === 401) {
          // Invalid token — sign out
          await persistToken(null, null);
          setUser(null);
          setProfileError(null);
          setStatus('unauthenticated');
        } else {
          // M1: non-auth error (network down, 500, etc.) → keep the session alive,
          // do NOT loop infinitely and do NOT kick the user to login.
          setProfileError(
            typeof e?.message === 'string' && e.message
              ? e.message
              : 'Unable to load your profile. Check your connection and try again.',
          );
        }
      } finally {
        setProfileLoading(false);
      }
    };
    run();
  }, [token, user, profileLoading, persistToken, refreshToken, profileRetrySeq]);

  const retryProfile = useCallback(async () => {
    setProfileError(null);
    profileAttemptedRef.current = false;
    setProfileRetrySeq(seq => seq + 1);
  }, []);

  // ── bind API client's auth accessor ───────────────────────────────────────

  const accountNotActiveLock = useRef(false);
  const handleAccountNotActive = useCallback(
    (nextStatus: InactiveAccountStatus = 'inactive') => {
      if (accountNotActiveLock.current) return;
      accountNotActiveLock.current = true;
      setUser(prev => {
        if (!prev) return prev;
        const keepSpecific =
          nextStatus === 'inactive' &&
          (prev.accountStatus === 'pending' ||
            prev.accountStatus === 'rejected' ||
            prev.accountStatus === 'disabled');
        return {
          ...prev,
          accountStatus: keepSpecific ? prev.accountStatus : nextStatus,
        };
      });
      try { router.replace('/(auth)/pending-approval' as any); } catch {}
      setTimeout(() => { accountNotActiveLock.current = false; }, 1500);
    },
    [router],
  );

  useEffect(() => {
    _bindAuthAccess(() => ({
      token,
      refreshToken,
      onTokens: async (newAccess: string, newRefresh?: string) => {
        // Called by the client after a successful silent refresh
        await persistToken(newAccess, newRefresh);
        setUser(prev =>
          prev
            ? { ...prev, token: newAccess, refreshToken: newRefresh || prev.refreshToken }
            : prev,
        );
      },
      onInvalid: () => { handleSessionLost(); },
      onAccountNotActive: (s?: InactiveAccountStatus) => { handleAccountNotActive(s); },
    }));
  }, [token, refreshToken, persistToken, handleAccountNotActive]);

  // ── sign-in ────────────────────────────────────────────────────────────────

  const signIn = useCallback(async (email: string, password: string): Promise<LoginResponse> => {
    const res = await login({ email, password });
    const accessToken = res.access_token;
    if (!accessToken) throw new Error('No token in response');
    if (!res.user_id) {
      await persistToken(null, null);
      throw new Error('Invalid authentication response');
    }
    await persistToken(accessToken, res.refresh_token ?? null);
    setRefreshTokenState(res.refresh_token ?? null);
    setUser({
      id: res.user_id,
      token: accessToken,
      role: res.role || undefined,
      profileComplete: !!res.profile_complete,
      refreshToken: res.refresh_token,
      accountStatus: res.account_status || 'active',
    });
    setStatus('authenticated');
    // Fire-and-forget full profile sync
    getMyProfile(accessToken)
      .then(p => {
        setUser(prev =>
          prev
            ? {
                ...prev,
                role: p.profile.role || prev.role,
                profileComplete: p.profile_complete,
                accountStatus:
                  (p.profile.account_verified as AccountStatus) || prev.accountStatus,
              }
            : prev,
        );
      })
      .catch(() => {});
    return res;
  }, [persistToken]);

  // ── sign-out ───────────────────────────────────────────────────────────────

  const signOut = useCallback(async () => {
    // M1: unregister push token *before* clearing the access token so the
    // request is still authenticated.  A failure here must not block sign-out.
    try {
      await expoPushService.unregisterDevice();
    } catch (err) {
      console.warn('[AuthContext] Push unregister failed during sign-out (non-fatal):', err);
    }

    await persistToken(null, null);
    setUser(null);
    setRefreshTokenState(null);
    setProfileError(null);
    profileAttemptedRef.current = false;
    setStatus('unauthenticated');

    // M1: clear the React Query cache on explicit sign-out so a subsequent
    // sign-in with a different account never sees stale data.
    try {
      getQueryClient().clear();
    } catch {}

    try { router.replace({ pathname: '/(auth)/login' } as any); } catch {}
  }, [persistToken, router]);

  // ── session loss (token expired with no refresh) ───────────────────────────

  const sessionLostLock = useRef(false);
  const handleSessionLost = useCallback(() => {
    if (sessionLostLock.current) return;
    sessionLostLock.current = true;
    (async () => {
      await persistToken(null, null);
      setUser(null);
      setRefreshTokenState(null);
      setProfileError(null);
      profileAttemptedRef.current = false;
      setStatus('unauthenticated');
      // M1: clear React Query cache on session loss too
      try { getQueryClient().clear(); } catch {}
      setTimeout(() => { sessionLostLock.current = false; }, 1500);
    })();
  }, [persistToken]);

  const markProfileComplete = useCallback(() => {
    setUser(prev => (prev ? { ...prev, profileComplete: true } : prev));
  }, []);

  // ── redirect on unauthenticated ────────────────────────────────────────────

  const lastStatusRef = useRef<AuthStatus>('initializing');
  useEffect(() => {
    if (
      status === 'unauthenticated' &&
      lastStatusRef.current !== 'unauthenticated'
    ) {
      if (pathname && !pathname.startsWith('/(auth)')) {
        try { router.replace({ pathname: '/(auth)/login' } as any); } catch {}
      }
    }
    lastStatusRef.current = status;
  }, [status, pathname, router]);

  // ── context value ──────────────────────────────────────────────────────────

  const value: AuthContextType = React.useMemo(
    () => ({
      token,
      user,
      status,
      loading: status === 'initializing' || loading || profileLoading,
      profileError,
      retryProfile,
      isAuthenticated: status === 'authenticated' && !!user,
      isAdmin: !!user && user.role === 'admin',
      isGraduated: !!user && user.accountStatus === 'graduated',
      signIn,
      signOut,
      markProfileComplete,
      handleSessionLost,
    }),
    [token, user, status, loading, profileLoading, profileError, retryProfile, signIn, signOut, markProfileComplete, handleSessionLost],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
