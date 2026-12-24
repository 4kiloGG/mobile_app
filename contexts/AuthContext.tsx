import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback, useRef } from 'react';
import { useRouter, usePathname } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { login } from '../services/auth';
import { getMyProfile } from '../services/profile';
import { _bindAuthAccess, type InactiveAccountStatus } from '../services/api/client';
import { LoginResponse, AccountStatus } from '../schemas/auth';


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
  status: AuthStatus; // coarse state machine
  loading: boolean;   // retained for backward compatibility (true while initializing or profile loading)
  isAuthenticated: boolean;
  isAdmin: boolean;
  isGraduated: boolean;
  signIn: (email: string, password: string) => Promise<LoginResponse>;
  signOut: () => Promise<void>;
  markProfileComplete: () => void;
  // Internal / diagnostic helpers (optional for consumers)
  handleSessionLost: () => void;
}


export const AuthContext = createContext<AuthContextType | undefined>(undefined);



export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<AuthStatus>('initializing');
  const [loading, setLoading] = useState(true); // legacy loading (initializing || profile fetch)
  const router = useRouter();
  const pathname = usePathname();

  // Placeholder user decode; expand with JWT claims or profile fetch later.
  const [user, setUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const profileAttemptedRef = useRef(false);

  const persistToken = useCallback(async (newToken: string | null, refreshToken?: string) => {
    setToken(newToken);
    try {
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && 'localStorage' in window) {
          if (newToken) {
            window.localStorage.setItem('authToken', newToken);
            if (refreshToken) window.localStorage.setItem('refreshToken', refreshToken);
          } else {
            window.localStorage.removeItem('authToken');
            window.localStorage.removeItem('refreshToken');
          }
        }
      } else {
        if (newToken) {
            await SecureStore.setItemAsync('authToken', newToken);
            if (refreshToken) await SecureStore.setItemAsync('refreshToken', refreshToken);
        } else {
            await SecureStore.deleteItemAsync('authToken');
            await SecureStore.deleteItemAsync('refreshToken');
        }
      }
    } catch (err) {
      // Non-fatal; still have in-memory token
      console.warn('Token persistence failed:', err);
    }
  }, []);

  const hydrate = useCallback(async () => {
    try {
      let stored: string | null = null;
      if (Platform.OS === 'web') {
        if (typeof window !== 'undefined' && 'localStorage' in window) {
          stored = window.localStorage.getItem('authToken');
        }
      } else {
        stored = await SecureStore.getItemAsync('authToken');
      }
      if (stored) {
        setToken(stored);
      } else {
        setStatus('unauthenticated');
      }
    } catch (e) {
      console.warn('Hydration failed:', e);
      setStatus('unauthenticated');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { hydrate(); }, [hydrate]);

  // Prefetch profile once token present but user missing (e.g., persisted token reload)
  useEffect(() => {
    const run = async () => {
      if (!token || profileLoading || profileAttemptedRef.current) return;
      if (user) { // already hydrated user
        setStatus('authenticated');
        return;
      }
      profileAttemptedRef.current = true;
      setProfileLoading(true);
      try {
        const res = await getMyProfile(token);
        if (!res?.profile?.user_id) {
          await persistToken(null);
          setUser(null);
          setStatus('unauthenticated');
          return;
        }
        setUser({
          id: res.profile.user_id,
          token,
          role: (res.profile.role || undefined),
          profileComplete: !!res.profile_complete,
          refreshToken: undefined,
          accountStatus: (res.profile.account_verified as AccountStatus) || 'active',
        });
        setStatus('authenticated');
      } catch (e: any) {
        if (e?.status === 401) { // invalid token
          await persistToken(null);
          setUser(null);
          setStatus('unauthenticated');
        } else {
          // Non-auth error; do not mark authenticated but allow retry by user via login
          setStatus(token ? 'authenticated' : 'unauthenticated');
        }
      } finally { setProfileLoading(false); }
    };
    run();
  }, [token, user, profileLoading, persistToken]);

  // Bind auth accessor for API client (refresh flow & inactive account gating)
  const accountNotActiveLock = useRef(false);
  const handleAccountNotActive = useCallback((nextStatus: InactiveAccountStatus = 'inactive') => {
    if (accountNotActiveLock.current) return;
    accountNotActiveLock.current = true;
    setUser(prev => {
      if (!prev) return prev;
      const keepSpecific =
        nextStatus === 'inactive' &&
        (prev.accountStatus === 'pending' || prev.accountStatus === 'rejected' || prev.accountStatus === 'disabled');
      return { ...prev, accountStatus: keepSpecific ? prev.accountStatus : nextStatus };
    });
    try { router.replace('/(auth)/pending-approval' as any); } catch {}
    setTimeout(() => { accountNotActiveLock.current = false; }, 1500);
  }, [router]);

  useEffect(() => {
    _bindAuthAccess(() => {
      return {
        token,
        refreshToken: user?.refreshToken || (typeof window !== 'undefined' && 'localStorage' in window ? window.localStorage.getItem('refreshToken') : null),
        onTokens: async (newAccess, newRefresh) => {
          await persistToken(newAccess, newRefresh);
          setUser(prev => prev ? { ...prev, token: newAccess, refreshToken: newRefresh || prev.refreshToken } : prev);
        },
        onInvalid: () => {
          handleSessionLost();
        },
        onAccountNotActive: (nextStatus) => {
          handleAccountNotActive(nextStatus);
        }
      };
    });
  }, [token, user, persistToken, handleAccountNotActive]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await login({ email, password });
    const accessToken = res.access_token;
    if (!accessToken) throw new Error('No token in response');
    if (!res.user_id) {
      await persistToken(null);
      throw new Error('Invalid authentication response');
    }
    await persistToken(accessToken, res.refresh_token);
    setUser({ id: res.user_id, token: accessToken, role: (res.role || undefined), profileComplete: !!res.profile_complete, refreshToken: res.refresh_token, accountStatus: res.account_status || 'active' });
    setStatus('authenticated');
    // Fire-and-forget profile fetch to sync any latest fields
    getMyProfile(accessToken).then(p => {
      setUser(prev => prev ? {
        ...prev,
        role: (p.profile.role || prev.role),
        profileComplete: p.profile_complete,
        accountStatus: (p.profile.account_verified as AccountStatus) || prev.accountStatus,
      } : prev);
    }).catch(()=>{});
    return res;
  }, [persistToken]);

  const signOut = useCallback(async () => {
    await persistToken(null);
    setUser(null);
    setStatus('unauthenticated');
  try { router.replace({ pathname: '/(auth)/login' } as any); } catch {}
  }, [persistToken, router]);

  // Centralized session loss handler (idempotent)
  const sessionLostLock = useRef(false);
  const handleSessionLost = useCallback(() => {
    if (sessionLostLock.current) return;
    sessionLostLock.current = true;
    (async () => {
      await persistToken(null);
      setUser(null);
      setStatus('unauthenticated');
      setTimeout(() => { sessionLostLock.current = false; }, 1500);
    })();
  }, [persistToken]);

  const markProfileComplete = useCallback(() => {
    setUser(prev => prev ? { ...prev, profileComplete: true } : prev);
  }, []);

  // Redirect logic: only when user becomes unauthenticated and we're on a protected route group
  const lastStatusRef = useRef<AuthStatus>('initializing');
  useEffect(() => {
    if (status === 'unauthenticated' && lastStatusRef.current !== 'unauthenticated') {
      // If outside auth group, navigate
      if (pathname && !pathname.startsWith('/(auth)')) {
  try { router.replace({ pathname: '/(auth)/login' } as any); } catch {}
      }
    }
    lastStatusRef.current = status;
  }, [status, pathname, router]);

  const value: AuthContextType = React.useMemo(() => ({
    token,
    user,
    status,
    loading: (status === 'initializing') || loading || profileLoading,
    isAuthenticated: status === 'authenticated' && !!user,
    isAdmin: !!user && user.role === 'admin',
    isGraduated: !!user && user.accountStatus === 'graduated',
    signIn,
    signOut,
    markProfileComplete,
    handleSessionLost
  }), [token, user, status, loading, profileLoading, signIn, signOut, markProfileComplete, handleSessionLost]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
