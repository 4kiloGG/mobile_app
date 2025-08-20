import React from 'react';
import { View, ViewProps } from 'react-native';
import clsx from 'clsx';

interface CardProps extends ViewProps {
  className?: string;
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({ className, style, padded = true, children, ...rest }) => {
  return (
    <View
      className={clsx('bg-white rounded-2xl shadow-xl shadow-forest/10 border border-lemongrass/20', padded && 'p-4', className)}
      style={style}
      {...rest}
    >
      {children}
    </View>
  );
};

export default Card;
