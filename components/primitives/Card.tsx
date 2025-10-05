import React from 'react';
import { View, ViewProps } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import clsx from 'clsx';

interface CardProps extends ViewProps {
  className?: string;
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({ className, style, padded = true, children, ...rest }) => {
  const { mode, colors } = useThemeTokens();
  const bg = mode === 'dark' ? colors.surfaceDepth : 'white';
  const border = mode === 'dark' ? 'border-olive/30' : 'border-lemongrass/20';
  return (
    <View
      className={clsx(bg === 'white' ? 'bg-white' : 'bg-[#111C18]', 'rounded-2xl shadow-xl', border, padded && 'p-4', className)}
      style={style}
      {...rest}
    >
      {children}
    </View>
  );
};

export default Card;
