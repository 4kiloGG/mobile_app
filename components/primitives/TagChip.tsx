import React from 'react';
import { View, Text, ViewProps } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface TagChipProps extends ViewProps {
  label: string;
  tone?: 'neutral' | 'accent' | 'success' | 'danger' | 'info' | 'draft';
  size?: 'sm' | 'md';
}

const SIZE_MAP = {
  sm: { px: 6, py: 2, fontSize: 10 },
  md: { px: 8, py: 4, fontSize: 12 },
};

// Token-driven pill tag
export const TagChip: React.FC<TagChipProps> = ({ label, tone = 'neutral', size = 'md', style, ...rest }) => {
  const { colors } = useThemeTokens();
  const sz = SIZE_MAP[size];
  let bg = colors.surfaceAlt;
  let fg = colors.charcoal;
  switch (tone) {
    case 'accent': bg = colors.accent; fg = colors.primaryContrast; break;
    case 'success': bg = colors.statusSuccess; fg = colors.primaryContrast; break;
    case 'danger': bg = colors.statusError; fg = colors.primaryContrast; break;
    case 'info': bg = colors.statusInfo; fg = colors.primaryContrast; break;
    case 'draft': bg = colors.statusDraft; fg = colors.primaryContrast; break;
    case 'neutral': default: bg = colors.surfaceAlt; fg = colors.textMuted; break;
  }
  return (
    <View
      accessibilityRole="text"
      style={[{ backgroundColor: bg, paddingHorizontal: sz.px, paddingVertical: sz.py, borderRadius: 999, marginRight: 8, marginBottom: 8 }, style]}
      {...rest}
    >
      <Text style={{ fontSize: sz.fontSize, color: fg, fontFamily: 'Inter-Medium' }}>{label}</Text>
    </View>
  );
};

export default TagChip;
