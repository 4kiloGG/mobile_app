import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { spacing } from '@/theme/spacing';

/** Shown from the API `attended` flag; never computed from the local attendance history. */
export default function AttendedBadge({ compact = false }: { compact?: boolean }) {
  const { colors } = useThemeTokens();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
        backgroundColor: compact ? undefined : colors.successText + '20',
        borderRadius: spacing[3],
        padding: compact ? 0 : spacing[3],
        marginTop: compact ? spacing[2] : 0,
      }}
    >
      <Ionicons name="checkmark-circle" size={compact ? 14 : 18} color={colors.successText} />
      <Typography
        variant={compact ? 'bodyXs' : 'bodySm'}
        style={{ color: colors.successText, fontFamily: 'Inter_600SemiBold' }}
      >
        Attended
      </Typography>
    </View>
  );
}
