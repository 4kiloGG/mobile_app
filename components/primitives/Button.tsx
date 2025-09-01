import React from 'react';
import { Pressable, Text, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

type Variant = 'solid' | 'outline' | 'ghost' | 'danger' | 'success';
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
}) => {
  const { colors, radii, shadows } = useThemeTokens();
  const sz = SIZE_PROPS[size];
  const baseStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sz.gap,
    paddingHorizontal: sz.px,
    paddingVertical: sz.py,
  borderRadius: radii.md,
  } as any;
  let bg: string | undefined = undefined;
  let borderColor: string | undefined = undefined;
  let borderWidth = 0;
  let textColor = colors.primaryContrast;

  switch (variant) {
    case 'solid':
      bg = colors.primary; textColor = colors.primaryContrast; break;
    case 'outline':
      borderColor = colors.borderSubtle; borderWidth = 1; textColor = colors.primary; bg = 'transparent'; break;
    case 'ghost':
      bg = 'transparent'; textColor = colors.primary; break;
    case 'danger':
      bg = colors.statusError; textColor = colors.primaryContrast; break;
    case 'success':
      bg = colors.statusSuccess; textColor = colors.primaryContrast; break;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      disabled={disabled || loading}
      style={[
        baseStyle,
        { backgroundColor: bg, borderColor, borderWidth, opacity: disabled ? 0.55 : 1 },
  (shadows as any).sm,
        style,
      ]}
      onPress={onPress}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {leftIcon}
          <Text style={[{ color: textColor, fontSize: sz.fontSize, fontFamily: 'Inter-SemiBold' }, textStyle]}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
};

export default Button;
