import React, { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import { login } from '../services/auth';


export interface User {
  id: string;
  token: string;
}

interface AuthContextType {
  token: string | null;
  user: User | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}


export const AuthContext = createContext<AuthContextType | undefined>(undefined);



export function AuthProvider({ children }: Readonly<{ children: ReactNode }>) {
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Placeholder user decode; expand with JWT claims or profile fetch later.
  const user: User | null = token ? { id: 'user', token } : null;

  const persistToken = useCallback(async (newToken: string | null) => {
    setToken(newToken);
    if (newToken) await SecureStore.setItemAsync('authToken', newToken);
    else await SecureStore.deleteItemAsync('authToken');
  }, []);

  const hydrate = useCallback(async () => {
    try {
      const stored = await SecureStore.getItemAsync('authToken');
      if (stored) setToken(stored);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { hydrate(); }, [hydrate]);

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await login({ email, password });
    // Assuming backend returns access_token or similar; adapt as needed
    const accessToken = (res as any).access_token || (res as any).session?.access_token;
    if (!accessToken) throw new Error('No token in response');
    await persistToken(accessToken);
  }, [persistToken]);

  const signOut = useCallback(async () => {
    await persistToken(null);
  }, [persistToken]);

  const value: AuthContextType = React.useMemo(() => ({ token, user, loading, signIn, signOut }), [token, user, loading, signIn, signOut]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
