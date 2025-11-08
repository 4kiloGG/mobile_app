import React from 'react';
import { View, Text } from 'react-native';

import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { AttendanceWindowStatus } from '@/services/courses';

interface AttendanceWindowCardProps {
  status: AttendanceWindowStatus | null;
  summary: string | null;
  range: string | null;
}

export default function AttendanceWindowCard({ status, summary, range }: AttendanceWindowCardProps) {
  const { colors } = useThemeTokens();

  if (!status) {
    return null;
  }

  return (
    <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Attendance Window</Text>
        {summary ? <Text style={{ color: colors.textMuted }}>{summary}</Text> : null}
        {range ? <Text style={{ color: colors.textMuted }}>{range}</Text> : null}
      </View>
    </Card>
  );
}
