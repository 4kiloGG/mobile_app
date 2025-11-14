import React from 'react';
import { View, Text } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CourseNotesTab() {
  const { colors } = useThemeTokens();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16, gap: 8 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Notes</Text>
      <Text style={{ color: colors.textMuted }}>Personal notes per resource will appear here. (Placeholder)</Text>
    </View>
  );
}
