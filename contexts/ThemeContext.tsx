import React, { createContext, useContext, PropsWithChildren, useState, useCallback, useEffect } from 'react';
import * as tokens from '../theme';
import { Appearance } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ThemeValue {
  mode: tokens.ThemeMode;
  colors: ReturnType<typeof tokens.getColors>;
  spacing: typeof import('../theme/spacing').spacing;
  radii: typeof import('../theme/radius').radii;
  shadows: typeof import('../theme/shadows').shadows;
  typography: typeof tokens.typography;
  gradients: typeof tokens.gradients;
  setMode: (m: tokens.ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

export const ThemeProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const system = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
  const [mode, setMode] = useState<tokens.ThemeMode>(system);
  // Load persisted preference
  
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('pref_theme');
        if (stored === 'light' || stored === 'dark') setMode(stored);
      } catch {}
    })();
  }, []);
  // Listen to system changes for auto-sync (optional future preference override)
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setMode(colorScheme === 'dark' ? 'dark' : 'light');
    });
    return () => sub.remove();
  }, []);
  const handleSet = useCallback((m: tokens.ThemeMode) => {
    setMode(m);
    AsyncStorage.setItem('pref_theme', m).catch(() => {});
  }, []);
  const toggleMode = useCallback(() => {
    setMode(m => {
      const next = m === 'light' ? 'dark' : 'light';
      AsyncStorage.setItem('pref_theme', next).catch(() => {});
      return next;
    });
  }, []);
  const value: ThemeValue = {
    mode,
    colors: tokens.getColors(mode),
  spacing: (tokens as any).spacing.spacing || (tokens as any).spacing,
  radii: (tokens as any).radii.radii || (tokens as any).radii,
  shadows: (tokens as any).shadows.shadows || (tokens as any).shadows,
    typography: tokens.typography,
    gradients: tokens.gradients,
    setMode: handleSet,
    toggleMode,
  };
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemeTokens = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeTokens must be used inside ThemeProvider');
  return ctx;
};
