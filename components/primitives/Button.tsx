import React from 'react';
import { Pressable, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import clsx from 'clsx';

export interface ButtonProps {
  title: string;
  onPress?: () => void | Promise<void>;
  loading?: boolean;
  variant?: 'primary' | 'outline';
  disabled?: boolean;
  className?: string;
  textClassName?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  loading,
  variant = 'primary',
  disabled,
  className,
  textClassName,
  leftIcon,
  rightIcon,
  style,
  textStyle,
}) => {
  const base = variant === 'primary' ? 'btn-primary' : 'btn-outline';
  return (
    <Pressable
      className={clsx(base, disabled && 'opacity-60', className)}
      disabled={disabled || loading}
      onPress={onPress}
      style={style}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? '#fff' : '#03291F'} />
      ) : (
        <>
          {leftIcon}
          <Text className={clsx('font-inter-semibold text-base', variant === 'outline' && 'text-forest', textClassName)} style={textStyle}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
};

export default Button;
