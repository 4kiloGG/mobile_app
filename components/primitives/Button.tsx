import React from 'react';
import { Pressable, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import clsx from 'clsx';
import { radii, shadows, colors } from '../../theme';

export interface ButtonProps {
  title: string;
  onPress?: () => void | Promise<void>;
  loading?: boolean;
  variant?: 'primary' | 'outline' | 'success' | 'danger';
  disabled?: boolean;
  className?: string;
  textClassName?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

const variantBaseClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary: 'btn-primary',
  outline: 'btn-outline',
  success: 'px-5 py-3 bg-green-600 active:bg-green-700',
  danger: 'px-5 py-3 bg-danger active:bg-red-700',
};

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
  const base = variantBaseClasses[variant];
  const textColor = variant === 'outline' ? 'text-forest' : 'text-white';
  return (
    <Pressable
      className={clsx(base, 'rounded-md', disabled && 'opacity-60', className)}
      disabled={disabled || loading}
      onPress={onPress}
      style={[{ borderRadius: radii.md }, shadows.sm, style]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? colors.forest : colors.primaryContrast} />
      ) : (
        <>
          {leftIcon}
          <Text className={clsx('font-inter-semibold text-base', textColor, textClassName)} style={textStyle}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
};

export default Button;
