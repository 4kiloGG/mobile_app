import React from 'react';
import { View, ViewProps } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import clsx from 'clsx';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { gradients } from '@/theme/gradients';

export type GradientKey = keyof typeof gradients;

interface GradientCardProps extends ViewProps {
  gradient?: GradientKey;
  overlayColor?: string; // optional overlay (e.g. rgba(0,0,0,0.2))
  padded?: boolean;
  rounded?: boolean;
}

export const GradientCard: React.FC<GradientCardProps> = ({
  gradient = 'cardBlue',
  overlayColor,
  padded = true,
  rounded = true,
  style,
  className,
  children,
  ...rest
}) => {
  const { mode } = useThemeTokens();
  const colorsSet = (gradients[gradient] || gradients.cardBlue) as readonly [string, string] | readonly string[];
  return (
    <View className={clsx(rounded && 'rounded-3xl overflow-hidden shadow-xl shadow-forest/20', className)} style={style} {...rest}>
  <LinearGradient colors={colorsSet as any} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ padding: padded ? 18 : 0 }}>
        {overlayColor && <View style={{ position: 'absolute', top:0,left:0,right:0,bottom:0, backgroundColor: overlayColor }} />}
        {children}
      </LinearGradient>
    </View>
  );
};

export default GradientCard;
