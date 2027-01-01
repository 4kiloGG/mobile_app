import React from 'react';
import { Text, TextProps } from 'react-native';
import clsx from 'clsx';
import { typography } from '../../theme';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface TypoProps extends TextProps {
  variant?: 'headingXL' | 'headingLg' | 'headingMd' | 'headingSm' | 'body' | 'bodyMd' | 'bodySm' | 'bodySmMuted' | 'bodyXs';
  className?: string;
}

const baseVariantMap: Record<NonNullable<TypoProps['variant']> | 'headingMd' | 'bodyMd', string> = {
  headingXL: 'text-4xl font-display',
  headingLg: 'text-2xl font-display',
  headingMd: 'text-xl font-display',
  headingSm: 'text-lg font-display',
  body: 'text-base font-inter',
  bodyMd: 'text-lg font-inter',
  bodySm: 'text-sm font-inter',
  bodySmMuted: 'text-sm font-inter',
  bodyXs: 'text-xs font-inter',
};

// A colour class such as text-white has to win over the default colour, which is an inline style.
const COLOR_CLASS = /(^|\s)text-(white|black|[a-z]+-\d{2,3})(\/\d+)?(?=\s|$)/;

export const Typography: React.FC<TypoProps> = ({ variant = 'body', className, children, style, ...rest }) => {
  // Could dynamically apply fontSize from typography.sizes if we decouple from Tailwind
  const { colors } = useThemeTokens();
  const isMuted = variant === 'bodySmMuted' || variant === 'bodyXs';
  const color = isMuted ? colors.textMuted : colors.charcoal;
  const classes = baseVariantMap[variant];
  return (
    <Text className={clsx(classes, className)} style={[className && COLOR_CLASS.test(className) ? undefined : { color }, style]} {...rest}>
      {children}
    </Text>
  );
};

export default Typography;
