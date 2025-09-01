import React from 'react';
import { TextInput, View, Text, TextInputProps } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';

export interface TextFieldProps extends Omit<TextInputProps, 'onChange'> {
  label?: string;
  error?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'outline' | 'filled';
  helperText?: string;
}

const SIZE_CONF = {
  sm: { py: 8, px: 10, fontSize: 13 },
  md: { py: 12, px: 14, fontSize: 15 },
  lg: { py: 16, px: 16, fontSize: 17 },
};

export const TextField: React.FC<TextFieldProps> = ({ label, error, size = 'md', variant = 'outline', helperText, style, ...rest }) => {
  const { colors, radii } = useThemeTokens();
  const conf = SIZE_CONF[size];
  const baseStyle = {
    paddingVertical: conf.py,
    paddingHorizontal: conf.px,
    fontSize: conf.fontSize,
    borderRadius: radii.md,
    color: colors.charcoal,
    borderWidth: variant === 'outline' ? 1 : 0,
    borderColor: error ? colors.statusError : colors.borderSubtle,
    backgroundColor: variant === 'filled' ? colors.surfaceAlt : colors.surface,
  } as any;
  return (
    <View style={{ width: '100%', marginBottom: 16 }}>
      {label && <Text style={{ fontSize: 12, fontFamily: 'Inter-SemiBold', color: colors.textMuted, marginBottom: 4 }}>{label}</Text>}
      <TextInput
        style={[baseStyle, style]}
        placeholderTextColor={colors.textPlaceholder}
        {...rest}
      />
      {error ? (
        <Text style={{ fontSize: 11, color: colors.statusError, marginTop: 4 }}>{error}</Text>
      ) : helperText ? (
        <Text style={{ fontSize: 11, color: colors.textMuted, marginTop: 4 }}>{helperText}</Text>
      ) : null}
    </View>
  );
};

export default TextField;
