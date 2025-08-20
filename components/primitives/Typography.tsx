import React from 'react';
import { Text, TextProps } from 'react-native';
import clsx from 'clsx';

interface TypoProps extends TextProps {
  variant?: 'headingXL' | 'bodySmMuted' | 'body' | 'bodySm' | 'headingLg';
  className?: string;
}

const variantMap: Record<NonNullable<TypoProps['variant']>, string> = {
  headingXL: 'heading-xl',
  headingLg: 'text-2xl font-bold text-forest font-display',
  body: 'text-base text-charcoal font-inter',
  bodySm: 'text-sm text-charcoal font-inter',
  bodySmMuted: 'body-sm-muted',
};

export const Typography: React.FC<TypoProps> = ({ variant = 'body', className, children, ...rest }) => {
  return (
    <Text className={clsx(variantMap[variant], className)} {...rest}>
      {children}
    </Text>
  );
};

export default Typography;
