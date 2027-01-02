import React, { useRef, useState } from 'react';
import { TextInput, View, Text, TextInputProps, Animated } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { timing } from '@/theme/motion';

export interface TextFieldProps extends Omit<TextInputProps, 'onChange'> {
  label?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'outline' | 'filled' | 'auth' | 'floating';
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  showPasswordStrength?: boolean;
}

const SIZE_CONF = {
  sm: { py: 10, px: 12, fontSize: 13, gap: 8 },
  md: { py: 16, px: 16, fontSize: 15, gap: 10 },
  lg: { py: 20, px: 20, fontSize: 17, gap: 12 },
};

export const TextField: React.FC<TextFieldProps> = ({ 
  label, 
  error, 
  size = 'md', 
  variant = 'outline', 
  helperText, 
  leftIcon,
  rightIcon,
  showPasswordStrength = false,
  value,
  style, 
  ...rest 
}) => {
  const { colors, radii } = useThemeTokens();
  const [isFocused, setIsFocused] = useState(false);
  const [hasContent, setHasContent] = useState(!!(value || rest.defaultValue));
  
  // Animation values
  const focusAnim = useRef(new Animated.Value(0)).current;
  const labelAnim = useRef(new Animated.Value(hasContent || !!rest.placeholder ? 1 : 0)).current;
  const borderAnim = useRef(new Animated.Value(0)).current;
  
  const conf = SIZE_CONF[size];
  
  const handleFocus: TextInputProps['onFocus'] = event => {
    rest.onFocus?.(event);
    setIsFocused(true);
    Animated.parallel([
      Animated.timing(focusAnim, {
        toValue: 1,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
      Animated.timing(labelAnim, {
        toValue: 1,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
      Animated.timing(borderAnim, {
        toValue: 1,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handleBlur: TextInputProps['onBlur'] = event => {
    rest.onBlur?.(event);
    setIsFocused(false);
    const shouldFloatLabel = hasContent || !!rest.placeholder;
    
    Animated.parallel([
      Animated.timing(focusAnim, {
        toValue: 0,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
      Animated.timing(labelAnim, {
        toValue: shouldFloatLabel ? 1 : 0,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
      Animated.timing(borderAnim, {
        toValue: 0,
        duration: timing.inputFocus,
        useNativeDriver: false,
      }),
    ]).start();
  };

  const handleChangeText = (text: string) => {
    setHasContent(text.length > 0);
    rest.onChangeText?.(text);
  };

  // Animated styles
  const animatedBorderColor = borderAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      error ? colors.statusError : colors.borderSubtle,
      error ? colors.statusError : colors.focusRing
    ],
  });

  const getBackgroundColors = () => {
    switch (variant) {
      case 'filled':
        return [colors.surfaceAlt, colors.surfaceHover];
      case 'auth':
        return [colors.surface, colors.surfaceHover];
      case 'floating':
        return [colors.surface, colors.surface];
      default: // outline
        return [colors.surface, colors.surface];
    }
  };

  const animatedBackgroundColor = focusAnim.interpolate({
    inputRange: [0, 1],
    outputRange: getBackgroundColors(),
  });

  const animatedLabelScale = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.85],
  });

  const animatedLabelY = labelAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -12],
  });

  const getPasswordStrength = (password: string): { strength: number; label: string } => {
    if (!password) return { strength: 0, label: '' };
    
    let score = 0;
    if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[!@#$%^&*(),.?":{}|<>]/.test(password)) score++;
  const labels = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'];
  return { strength: score, label: labels[score] };
  };

  const passwordStrength = showPasswordStrength && typeof value === 'string' 
    ? getPasswordStrength(value) 
    : null;

  const labelShift = label && variant !== 'floating' ? 6 : 0;
  const baseStyle = {
    flex: 1,
    minWidth: 0,
    // The raised label sits inside the field, so the text moves down to stay clear of it.
    paddingTop: conf.py + labelShift,
    paddingBottom: conf.py - labelShift,
    paddingHorizontal: leftIcon || rightIcon ? 0 : conf.px,
    fontSize: conf.fontSize,
    borderRadius: radii.md,
    color: colors.charcoal,
    fontFamily: 'Inter_400Regular',
    letterSpacing: -0.1,
  } as any;

  const getBorderWidth = () => {
    switch (variant) {
      case 'filled':
        return 0;
      case 'auth':
        return 1.5;
      case 'floating':
        return 2;
      default: // outline
        return 1;
    }
  };

  const getContainerStyle = () => {
    const baseStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: leftIcon || rightIcon ? conf.px : 0,
      gap: leftIcon || rightIcon ? conf.gap : 0,
      borderWidth: getBorderWidth(),
      borderColor: animatedBorderColor,
      backgroundColor: animatedBackgroundColor,
      minHeight: conf.py * 2 + conf.fontSize * 1.2,
    };

    switch (variant) {
      case 'auth':
        return {
          ...baseStyle,
          borderRadius: radii.lg,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 2,
        };
      case 'floating':
        return {
          ...baseStyle,
          borderRadius: radii.md,
          marginTop: 8, // Space for floating label
        };
      default:
        return {
          ...baseStyle,
          borderRadius: radii.md,
        };
    }
  };

  const containerStyle = getContainerStyle() as any;

  return (
    <View style={{ width: '100%', marginBottom: 16 }}>
      {/* Floating Label */}
      {label && (
        <Animated.View
          style={{
            position: 'absolute',
            left: variant === 'floating' 
              ? (leftIcon ? conf.px + conf.gap + 20 : 16)
              : (leftIcon ? conf.px + conf.gap + 20 : conf.px),
            top: variant === 'floating' 
              ? -8  // Position on the border line
              : conf.py + 1,
            zIndex: 1,
            backgroundColor: variant === 'filled' ? 'transparent' : colors.surface,
            paddingHorizontal: variant === 'floating' ? 8 : (variant === 'outline' ? 4 : 0),
            transformOrigin: 'left',
            transform: [
              { scale: animatedLabelScale },
              { translateY: variant === 'floating' ? 0 : animatedLabelY },
            ],
          }}
        >
          <Text style={{ 
            fontSize: variant === 'floating' ? 11 : 12, 
            fontFamily: 'Inter_600SemiBold', 
            color: isFocused ? colors.primary : colors.textMuted,
          }}>
            {label}
          </Text>
        </Animated.View>
      )}

      <Animated.View style={containerStyle}>
        {leftIcon && (
          <View style={{ opacity: isFocused ? 1 : 0.6 }}>
            {leftIcon}
          </View>
        )}
        
        <TextInput
          accessibilityLabel={label}
          {...rest}
          style={[baseStyle, style]}
          placeholderTextColor={colors.textPlaceholder}
          value={value}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChangeText={handleChangeText}
        />
        
        {rightIcon && (
          <View style={{ opacity: isFocused ? 1 : 0.6 }}>
            {rightIcon}
          </View>
        )}
      </Animated.View>

      {/* Password Strength Indicator */}
      {passwordStrength && passwordStrength.strength > 0 && (
        <View style={{ marginTop: 6 }}>
          <View style={{ 
            flexDirection: 'row', 
            gap: 2, 
            marginBottom: 2,
          }}>
            {[1, 2, 3, 4, 5].map((level) => (
              <View
                key={level}
                style={{
                  flex: 1,
                  height: 2,
                  borderRadius: 1,
            backgroundColor: level <= passwordStrength.strength 
              ? (passwordStrength.strength <= 2 ? colors.statusError : 
                passwordStrength.strength <= 3 ? colors.statusDraft : 
                colors.statusSuccess)
              : colors.surfaceAlt,
                }}
              />
            ))}
          </View>
          <Text style={{ 
            fontSize: 11, 
            fontFamily: 'Inter_500Medium',
       color: passwordStrength.strength <= 2 ? colors.statusError : 
         passwordStrength.strength <= 3 ? colors.statusDraft : 
         colors.statusSuccess,
          }}>
            {passwordStrength.label}
          </Text>
        </View>
      )}

      {/* Error/Helper Text */}
      {error ? (
        <Animated.View style={{ 
          marginTop: 4,
          transform: [{ scale: focusAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [1, 1.02],
          })}],
        }}>
          <Text style={{ 
            fontSize: 11, 
            color: colors.statusError, 
            fontFamily: 'Inter_500Medium',
          }}>
            {error}
          </Text>
        </Animated.View>
      ) : helperText ? (
        <Text style={{ 
          fontSize: 11, 
          color: colors.textMuted, 
          marginTop: 4,
          fontFamily: 'Inter_400Regular',
        }}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

export default TextField;
