import React, { useRef, useState } from 'react';
import { Pressable, Text, ActivityIndicator, ViewStyle, TextStyle, Animated } from 'react-native';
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
  haptic?: boolean;
}

const SIZE_PROPS: Record<Size, { px: number; py: number; fontSize: number; gap: number } > = {
  sm: { px: 12, py: 8, fontSize: 13, gap: 6 },
  md: { px: 16, py: 12, fontSize: 15, gap: 8 },
  lg: { px: 20, py: 16, fontSize: 17, gap: 10 },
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
  haptic = true,
}) => {
  const { colors, radii, shadows } = useThemeTokens();
  const [isPressed, setIsPressed] = useState(false);
  
  // Animation values
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const shadowAnim = useRef(new Animated.Value(1)).current;
  
  const sz = SIZE_PROPS[size];
  
  const baseStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz.gap,
    paddingHorizontal: sz.px,
    paddingVertical: sz.py,
    borderRadius: radii.md,
    // Remove transform from here, apply to Animated.View instead
  } as any;

  // Enhanced color logic with interaction states
  let bg: string | undefined = undefined;
  let borderColor: string | undefined = undefined;
  let borderWidth = 0;
  let textColor = colors.primaryContrast;

  switch (variant) {
    case 'solid':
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
      textColor = colors.primaryContrast;
      break;
    case 'success':
      bg = isPressed ? colors.successPressed : colors.statusSuccess;
      textColor = colors.primaryContrast;
      break;
    case 'gradient':
      // Will be handled with LinearGradient wrapper
      bg = isPressed ? colors.primaryPressed : colors.primary;
      textColor = colors.primaryContrast;
      break;
  }

  const handlePressIn = () => {
    setIsPressed(true);
    // Separate animations to avoid native driver conflicts
    Animated.timing(scaleAnim, {
      toValue: 0.96,
      duration: timing.buttonPress,
      useNativeDriver: true,
    }).start();
    
    Animated.timing(shadowAnim, {
      toValue: 0.7,
      duration: timing.buttonPress,
      useNativeDriver: false,
    }).start();
  };

  const handlePressOut = () => {
    setIsPressed(false);
    // Separate animations to avoid native driver conflicts
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: timing.buttonPress,
      useNativeDriver: true,
    }).start();
    
    Animated.timing(shadowAnim, {
      toValue: 1,
      duration: timing.buttonPress,
      useNativeDriver: false,
    }).start();
  };

  const dynamicShadow = {
    ...((shadows as any).sm || {}),
    shadowOpacity: shadowAnim,
  };

  return (
    <Animated.View style={[dynamicShadow]}>
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel || title}
          disabled={disabled || loading}
          style={[
            baseStyle,
            { 
              backgroundColor: bg, 
              borderColor, 
              borderWidth, 
              opacity: disabled ? 0.55 : 1 
            },
            style,
          ]}
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
        >
          {loading ? (
            <ActivityIndicator color={textColor} size="small" />
          ) : (
            <>
              {leftIcon}
              <Text style={[{ 
                color: textColor, 
                fontSize: sz.fontSize, 
                fontFamily: 'Inter_600SemiBold',
                letterSpacing: -0.2,
              }, textStyle]}>
                {title}
              </Text>
              {rightIcon}
            </>
          )}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
};

export default Button;
