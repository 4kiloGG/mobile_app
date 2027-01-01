import React, { useRef, useState } from 'react';
import { ActivityIndicator, Animated, Pressable, Text, TextStyle, ViewStyle } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { timing } from '@/theme/motion';

type Variant = 'solid' | 'outline' | 'ghost' | 'danger' | 'success' | 'gradient';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress?: () => void | Promise<void>;
  loading?: boolean;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: ViewStyle;
  textStyle?: TextStyle;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  fullWidth?: boolean;
  haptic?: boolean;
}

const SIZE_PROPS: Record<Size, { px: number; py: number; minHeight: number; fontSize: number; gap: number }> = {
  sm: { px: 12, py: 8, minHeight: 44, fontSize: 13, gap: 6 },
  md: { px: 16, py: 12, minHeight: 48, fontSize: 15, gap: 8 },
  lg: { px: 20, py: 14, minHeight: 52, fontSize: 17, gap: 10 },
};

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  loading,
  variant = 'solid',
  size = 'md',
  disabled,
  leftIcon,
  rightIcon,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  fullWidth = false,
}) => {
  const { colors, radii, shadows } = useThemeTokens();
  const [isPressed, setIsPressed] = useState(false);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const sz = SIZE_PROPS[size];
  const isDisabled = Boolean(disabled || loading);

  let bg: string | undefined;
  let borderColor: string | undefined;
  let borderWidth = 0;
  let textColor = colors.primaryContrast;

  switch (variant) {
    case 'solid':
    case 'gradient':
      bg = isPressed ? colors.primaryPressed : colors.primary;
      textColor = colors.primaryContrast;
      break;
    case 'outline':
      borderColor = isPressed ? colors.primary : colors.borderSubtle;
      borderWidth = 1;
      textColor = colors.primary;
      bg = isPressed ? colors.surfacePressed : 'transparent';
      break;
    case 'ghost':
      bg = isPressed ? colors.surfacePressed : 'transparent';
      textColor = colors.primary;
      break;
    case 'danger':
      bg = isPressed ? colors.errorPressed : colors.statusError;
      textColor = '#FFFFFF';
      break;
    case 'success':
      bg = isPressed ? colors.successPressed : colors.statusSuccess;
      textColor = '#FFFFFF';
      break;
  }

  const handlePressIn = () => {
    setIsPressed(true);
    Animated.timing(scaleAnim, {
      toValue: 0.97,
      duration: timing.buttonPress,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    setIsPressed(false);
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: timing.buttonPress,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={[
        variant === 'ghost' || variant === 'outline' ? undefined : (shadows as any)?.sm,
        fullWidth ? { width: '100%' } : undefined,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: Boolean(loading) }}
        disabled={isDisabled}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: sz.gap,
            minHeight: sz.minHeight,
            paddingHorizontal: sz.px,
            paddingVertical: sz.py,
            borderRadius: radii?.md ?? 12,
            backgroundColor: bg,
            borderColor,
            borderWidth,
            opacity: disabled ? 0.55 : 1,
            width: fullWidth ? '100%' : undefined,
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={textColor} size="small" />
        ) : (
          <>
            {leftIcon}
            <Text
              numberOfLines={1}
              style={[
                {
                  color: textColor,
                  fontSize: sz.fontSize,
                  fontFamily: 'Inter_600SemiBold',
                },
                textStyle,
              ]}
            >
              {title}
            </Text>
            {rightIcon}
          </>
        )}
      </Pressable>
    </Animated.View>
  );
};

export default Button;
