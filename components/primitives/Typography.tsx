import React from 'react';
import { Text, TextProps } from 'react-native';
import clsx from 'clsx';
import { typography } from '../../theme';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface TypoProps extends TextProps {
  variant?: 'headingXL' | 'headingLg' | 'headingSm' | 'body' | 'bodySm' | 'bodySmMuted' | 'bodyXs';
  className?: string;
}

const baseVariantMap: Record<NonNullable<TypoProps['variant']>, string> = {
  headingXL: 'text-4xl font-display',
  headingLg: 'text-2xl font-display',
  headingSm: 'text-xl font-display',
  body: 'text-base font-inter',
  bodySm: 'text-sm font-inter',
  bodySmMuted: 'text-sm font-inter',
  bodyXs: 'text-xs font-inter',
};

export const Typography: React.FC<TypoProps> = ({ variant = 'body', className, children, style, ...rest }) => {
  // Could dynamically apply fontSize from typography.sizes if we decouple from Tailwind
  const { colors, mode } = useThemeTokens();
  const isMuted = variant === 'bodySmMuted' || variant === 'bodyXs';
  const color = isMuted ? (mode === 'dark' ? '#8DA59D' : '#555555') : (mode === 'dark' ? colors.charcoal : colors.charcoal);
  const classes = baseVariantMap[variant];
  return (
    <Text className={clsx(classes, className)} style={[{ color }, style]} {...rest}>
      {children}
    </Text>
  );
};

export default Typography;
