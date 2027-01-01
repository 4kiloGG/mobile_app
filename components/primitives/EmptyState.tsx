import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  action?: React.ReactNode;
  compact?: boolean;
}

export function EmptyState({ icon, title, description, action, compact = false }: EmptyStateProps) {
  const { colors } = useThemeTokens();

  return (
    <View
      accessibilityRole="summary"
      style={{
        flex: compact ? undefined : 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: compact ? 24 : 36,
        paddingVertical: compact ? 28 : 56,
      }}
    >
      <LinearGradient
        colors={[colors.forest, colors.brandEmphasis]}
        style={{
          width: compact ? 52 : 64,
          height: compact ? 52 : 64,
          borderRadius: compact ? 26 : 32,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: compact ? 16 : 24,
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons name={icon} size={compact ? 24 : 30} color="#FFFFFF" />
      </LinearGradient>

      <Typography
        variant="headingMd"
        style={{
          color: colors.charcoal,
          fontFamily: 'Inter_700Bold',
          textAlign: 'center',
          marginBottom: 8,
        }}
      >
        {title}
      </Typography>

      <Typography
        variant="bodyMd"
        style={{
          color: colors.textMuted,
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 22,
          marginBottom: action ? (compact ? 20 : 28) : 0,
        }}
      >
        {description}
      </Typography>

      {action}
    </View>
  );
}

export default EmptyState;
