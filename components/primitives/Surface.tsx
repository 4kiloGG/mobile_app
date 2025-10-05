import React from 'react';
import { View, ViewProps } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

export interface SurfaceProps extends ViewProps {
  elevation?: 0 | 1 | 2 | 3;
  variant?: 'default' | 'alt' | 'translucent';
  padded?: boolean;
}

export const Surface: React.FC<SurfaceProps> = ({ elevation = 0, variant = 'default', padded, style, children, ...rest }) => {
  const { colors, shadows, radii } = useThemeTokens();
  let backgroundColor = colors.surface;
  if (variant === 'alt') backgroundColor = colors.surfaceAlt;
  if (variant === 'translucent') backgroundColor = colors.surfaceTranslucent;
  const shadowKey = elevation === 0 ? 'none' : elevation === 1 ? 'sm' : elevation === 2 ? 'md' : 'lg';
  const shadow = (shadows as any)[shadowKey];
  return (
    <View
      style={[{ backgroundColor, borderRadius: radii.lg, padding: padded ? 16 : undefined }, shadow, style]}
      {...rest}
    >
      {children}
    </View>
  );
};

export default Surface;