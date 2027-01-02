import React from 'react';
import { KeyboardAvoidingView, Platform } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';

/**
 * Ends every screen at the keyboard on Android, which no longer makes the window smaller when the app draws
 * edge to edge. On iOS each form has its own KeyboardAvoidingView.
 */
export function KeyboardSpace({ children }: { children: React.ReactNode }) {
  const { colors } = useThemeTokens();
  const keyboardOpen = useKeyboardOpen();
  return (
    <KeyboardAvoidingView
      // Off while closed: on Android the view would keep a gap as high as the navigation bar.
      enabled={Platform.OS === 'android' && keyboardOpen}
      behavior="padding"
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {children}
    </KeyboardAvoidingView>
  );
}
