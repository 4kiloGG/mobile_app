import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { login } from '../services/auth';
import { LoginResponse } from '../schemas/auth';


export interface User {
  id: string;
  token: string;
  role?: string;
  profileComplete: boolean;
  refreshToken?: string;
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

  // Placeholder user decode; expand with JWT claims or profile fetch later.
  const [user, setUser] = useState<User | null>(null);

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

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await login({ email, password });
    const accessToken = res.access_token;
    if (!accessToken) throw new Error('No token in response');
    await persistToken(accessToken, res.refresh_token);
    setUser({ id: res.user_id, token: accessToken, role: res.role, profileComplete: !!res.profile_complete, refreshToken: res.refresh_token });
    return res;
  }, [persistToken]);

  const signOut = useCallback(async () => {
    await persistToken(null);
    setUser(null);
  }, [persistToken]);

  const markProfileComplete = useCallback(() => {
    setUser(prev => prev ? { ...prev, profileComplete: true } : prev);
  }, []);

  const value: AuthContextType = React.useMemo(() => ({ token, user, loading, signIn, signOut, markProfileComplete }), [token, user, loading, signIn, signOut, markProfileComplete]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
