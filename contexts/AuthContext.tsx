import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import { useRouter } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { login } from '../services/auth';
import { getMyProfile } from '../services/profile';
import { _bindAuthAccess } from '../services/api/client';
import { LoginResponse, AccountStatus } from '../schemas/auth';


export interface User {
  id: string;
  token: string;
  role?: string;
  profileComplete: boolean;
  refreshToken?: string;
  accountStatus: AccountStatus;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<LoginResponse>;
  signOut: () => Promise<void>;
  markProfileComplete: () => void;
}


export const AuthContext = createContext<AuthContextType | undefined>(undefined);



export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Placeholder user decode; expand with JWT claims or profile fetch later.
  const [user, setUser] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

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
  if (stored) setToken(stored);
    } catch (e) {
      console.warn('Hydration failed:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { hydrate(); }, [hydrate]);

  // Prefetch profile once token present but user missing (e.g., persisted token reload)
  useEffect(() => {
    const run = async () => {
      if (user || !token || profileLoading) return;
      setProfileLoading(true);
      try {
        const res = await getMyProfile(token);
        setUser(prev => prev ? prev : { id: res.profile.user_id, token, role: (res.profile.role || undefined), profileComplete: !!res.profile_complete, refreshToken: undefined, accountStatus: 'active' });
      } catch (e) {
        // Ignore; likely 404 until completed registration path
      } finally { setProfileLoading(false); }
    };
    run();
  }, [token, user, profileLoading]);

  // Bind auth accessor for API client (refresh flow)
  useEffect(() => {
    _bindAuthAccess(() => {
      return {
        token,
        refreshToken: user?.refreshToken || (typeof window !== 'undefined' ? window.localStorage.getItem('refreshToken') : null),
        onTokens: async (newAccess, newRefresh) => {
          await persistToken(newAccess, newRefresh);
          setUser(prev => prev ? { ...prev, token: newAccess, refreshToken: newRefresh || prev.refreshToken } : prev);
        }
      };
    });
  }, [token, user, persistToken]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await login({ email, password });
    const accessToken = res.access_token;
    if (!accessToken) throw new Error('No token in response');
    await persistToken(accessToken, res.refresh_token);
  setUser({ id: res.user_id, token: accessToken, role: (res.role || undefined), profileComplete: !!res.profile_complete, refreshToken: res.refresh_token, accountStatus: res.account_status || 'active' });
    // Fire-and-forget profile fetch to sync any latest fields
    getMyProfile(accessToken).then(p => {
      setUser(prev => prev ? { ...prev, role: (p.profile.role || prev.role), profileComplete: p.profile_complete } : prev);
    }).catch(()=>{});
    return res;
  }, [persistToken]);

  const signOut = useCallback(async () => {
    await persistToken(null);
    setUser(null);
    // Redirect to login for a simpler post-logout flow
    try {
      router.replace('/(auth)/login');
    } catch {}
  }, [persistToken, router]);

  const markProfileComplete = useCallback(() => {
    setUser(prev => prev ? { ...prev, profileComplete: true } : prev);
  }, []);

  const value: AuthContextType = React.useMemo(() => ({ token, user, loading: loading || profileLoading, signIn, signOut, markProfileComplete }), [token, user, loading, profileLoading, signIn, signOut, markProfileComplete]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
