import React, { useState } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import TextField from '@/components/primitives/TextField';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { loginSchema } from '@/schemas/auth';

interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>;
  onForgotPassword: (email: string) => void;
  loading: boolean;
  animationValue: Animated.Value;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSubmit,
  onForgotPassword,
  loading,
  animationValue,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const { colors } = useThemeTokens();

  const handleSubmit = async () => {
    // Client-side validation
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      parsed.error.issues.forEach(i => {
        const k = i.path[0] as 'email' | 'password';
        if (!fieldErrors[k]) fieldErrors[k] = i.message;
      });
      setErrors(fieldErrors);
      return;
    } else {
      setErrors({});
    }

    await onSubmit(email, password);
  };

  return (
    <Animated.View
      style={{
        opacity: animationValue,
        transform: [{
          translateY: animationValue.interpolate({
            inputRange: [0, 1],
            outputRange: [40, 0],
          })
        }],
      }}
    >
      {/* Email Input - 24px bottom margin for input group */}
      <View style={{ marginBottom: 24 }}>
        <TextField 
          label="Email Address"
          placeholder="Enter your email"
          value={email} 
          onChangeText={setEmail} 
          autoCapitalize="none" 
          keyboardType="email-address" 
          error={errors.email}
          variant="auth"
          size="lg"
          leftIcon={
            <Ionicons 
              name="mail-outline" 
              size={20} 
              color={colors.textMuted} 
            />
          }
        />
      </View>
      
      {/* Password Input - 24px bottom margin */}
      <View style={{ marginBottom: 24 }}>
        <TextField 
          label="Password"
          placeholder="Enter your password"
          value={password} 
          onChangeText={setPassword} 
          secureTextEntry={!isPasswordVisible}
          error={errors.password}
          variant="auth"
          size="lg"
          leftIcon={
            <Ionicons 
              name="lock-closed-outline" 
              size={20} 
              color={colors.textMuted} 
            />
          }
          rightIcon={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isPasswordVisible ? 'Hide password' : 'Show password'}
              hitSlop={8}
              onPress={() => setIsPasswordVisible(!isPasswordVisible)}
              style={{ 
                padding: 8,
                borderRadius: 6,
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <Ionicons 
                name={isPasswordVisible ? "eye-off-outline" : "eye-outline"} 
                size={18} 
                color={colors.textMuted} 
              />
            </Pressable>
          }
        />
      </View>

      {/* Forgot Password - 40px bottom margin before CTA for professional spacing */}
      <Pressable
        cssInterop={false}
        accessibilityRole="button"
        accessibilityLabel="Forgot Password?"
        hitSlop={8}
        style={({ pressed }) => ({
          alignItems: 'flex-end', 
          marginBottom: 40,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        })} 
        onPress={() => onForgotPassword(email.trim())}
      >
        <Typography 
          variant="bodySmMuted" 
          style={{ 
            color: colors.primary, 
            fontSize: 13,
            fontFamily: 'Inter_600SemiBold',
          }}
        >
          Forgot Password?
        </Typography>
      </Pressable>

      {/* Sign In Button - Primary CTA */}
      <View style={{ marginBottom: 24 }}>
        <Button 
          title="Sign In" 
          onPress={handleSubmit} 
          loading={loading}
          size="lg"
          style={{
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 12,
            elevation: 8,
          }}
        />
      </View>
    </Animated.View>
  );
};