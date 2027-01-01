import React from 'react';
import { Text, View, ViewStyle } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';

export type StatusBadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusBadgeProps {
  label: string;
  tone?: StatusBadgeTone;
  style?: ViewStyle;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  style,
}) => {
  const { colors, mode } = useThemeTokens();

  const palette: Record<StatusBadgeTone, { bg: string; fg: string }> = {
    success: {
      bg: mode === 'dark' ? 'rgba(22, 163, 74, 0.24)' : '#DCFCE7',
      fg: mode === 'dark' ? '#86EFAC' : '#166534',
    },
    warning: {
      bg: mode === 'dark' ? 'rgba(227, 179, 65, 0.24)' : '#FEF3C7',
      fg: mode === 'dark' ? '#FDE68A' : '#92400E',
    },
    danger: {
      bg: mode === 'dark' ? 'rgba(220, 38, 38, 0.24)' : '#FEE2E2',
      fg: mode === 'dark' ? '#FCA5A5' : '#991B1B',
    },
    info: {
      bg: mode === 'dark' ? 'rgba(56, 189, 248, 0.22)' : '#E0F2FE',
      fg: mode === 'dark' ? '#BAE6FD' : '#075985',
    },
    neutral: {
      bg: colors.surfaceHover ?? colors.surfaceAlt ?? '#E5E7EB',
      fg: colors.charcoal,
    },
  };

  const theme = palette[tone];

  return (
    <View
      accessibilityRole="text"
      style={[
        {
          alignSelf: 'flex-start',
          paddingHorizontal: 10,
          paddingVertical: 4,
          borderRadius: 999,
          backgroundColor: theme.bg,
        },
        style,
      ]}
    >
      <Text
        numberOfLines={1}
        style={{
          color: theme.fg,
          fontSize: 12,
          lineHeight: 16,
          fontFamily: 'Inter_600SemiBold',
        }}
      >
        {label}
      </Text>
    </View>
  );
};

export default StatusBadge;
