import React from 'react';
import { Pressable, View } from 'react-native';

import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
}

/** A request failed: say why, and let the user try again. */
export function LoadError({ message, onRetry }: LoadErrorProps) {
  const { colors } = useThemeTokens();
  return (
    <View style={{ alignItems: 'center', padding: 20 }}>
      <Typography style={{ color: colors.statusError, textAlign: 'center', marginBottom: 8 }}>{message}</Typography>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 16 }}
      >
        <Typography style={{ color: colors.primary }}>Try again</Typography>
      </Pressable>
    </View>
  );
}
