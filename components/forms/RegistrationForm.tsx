import React, { useState } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { registerStudent } from '@/services/registration';
import { registrationSchema } from '@/schemas/registration';
import { getBatchYearOptions } from '@/utils/ethiopian-calendar';
import TextField from '../primitives/TextField';
import Button from '../primitives/Button';
import Select from '../primitives/Select';
import ModalNotice from '../primitives/ModalNotice';
import { useThemeTokens } from '@/contexts/ThemeContext';

const batchOptions = getBatchYearOptions();

interface RegistrationFormProps {
  onSuccess?: () => void;
  onSubmit?: (firstName: string, lastName: string, email: string, password: string) => Promise<void>;
  loading?: boolean;
  animationValue: Animated.Value;
}

export default function RegistrationForm({ 
  onSuccess, 
  onSubmit,
  loading: externalLoading = false,
  animationValue 
}: RegistrationFormProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [batchYear, setBatchYear] = useState<string | null>(null);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [internalLoading, setInternalLoading] = useState(false);
  const [errors, setErrors] = useState<{ first_name?: string; last_name?: string; email?: string; password?: string; batch_year?: string }>({});
  const [showSuccess, setShowSuccess] = useState(false);
  const { colors } = useThemeTokens();
  const router = useRouter();

  const loading = externalLoading || internalLoading;

  const handleRegister = async () => {
    // Split full name into first and last name
    const nameParts = fullName.trim().split(' ');
    const firstName = nameParts[0] || '';
    const lastName = nameParts.slice(1).join(' ') || '';

    const parse = registrationSchema.safeParse({
      first_name: firstName,
      last_name: lastName,
      email: email.trim().toLowerCase(),
      password,
      ...(batchYear ? { batch_year: Number(batchYear) } : {}),
    });
    if (!parse.success) {
      const fieldErrors: any = {};
      parse.error.issues.forEach(issue => {
        const key = issue.path[0] as 'first_name' | 'last_name' | 'email' | 'password' | 'batch_year';
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      });
      setErrors(fieldErrors);
      return;
    } else {
      setErrors({});
    }
    setInternalLoading(true);
    try {
      const result = await registerStudent(parse.data);
      if (onSuccess) onSuccess();
      setFullName('');
      setEmail('');
      setPassword('');
      setBatchYear(null);
      
      // Always show email verification success message
      setShowSuccess(true);
    } catch (e: any) {
      const code = String(e?.code || '').toLowerCase();
      const msg = String(e?.message || 'Registration failed');
      if (code === 'batch_year_too_old' || msg.toLowerCase().includes('batch_year_too_old')) {
        setErrors(prev => ({
          ...prev,
          batch_year: 'That batch year is too far in the past. Please select one of the last 5 years.',
        }));
      } else {
        setErrors(prev => ({ ...prev, email: msg }));
      }
    } finally {
      setInternalLoading(false);
    }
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
      {/* Full Name Field */}
      <View style={{ marginBottom: 24 }}>
        <TextField 
          label="Full Name"
          placeholder="Enter your full name"
          value={fullName} 
          onChangeText={setFullName} 
          autoCapitalize="words"
          error={errors.first_name || errors.last_name}
          variant="auth"
          size="lg"
          leftIcon={
            <Ionicons 
              name="person-outline" 
              size={20} 
              color={colors.textMuted} 
            />
          }
        />
      </View>
      
      {/* Email Input */}
      <View style={{ marginBottom: 24 }}>
        <TextField 
          label="AAU Student Email"
          placeholder="name.ugr-1234-16@aau.edu.et"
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
      
      {/* Password Input */}
      <View style={{ marginBottom: 24 }}>
        <TextField 
          label="Password"
          placeholder="Create a strong password"
          value={password} 
          onChangeText={setPassword} 
          secureTextEntry={!isPasswordVisible}
          error={errors.password}
          variant="auth"
          size="lg"
          showPasswordStrength={true}
          leftIcon={
            <Ionicons 
              name="lock-closed-outline" 
              size={20} 
              color={colors.textMuted} 
            />
          }
          rightIcon={
            <Pressable accessibilityRole="button" accessibilityLabel={isPasswordVisible ? "Hide password" : "Show password"} 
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

      {/* Optional Batch Picker */}
      <View style={{ marginBottom: 32 }}>
        <Select
          value={batchYear}
          options={batchOptions}
          onChange={(val) => {
            setBatchYear(val);
            setErrors(prev => ({ ...prev, batch_year: undefined }));
          }}
          error={errors.batch_year}
          placeholder="Batch (E.C. year joined, optional)"
        />
      </View>

      {/* Create Account Button */}
      <View style={{ marginBottom: 24 }}>
        <Button 
          title="Create Account" 
          onPress={handleRegister} 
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

      {/* Success Modal */}
      <ModalNotice
        open={showSuccess}
        title="Registration Successful!"
        message="We sent a confirmation link to your email. Please verify your email, then log in to complete your profile."
        confirmLabel="Go to Login"
        onConfirm={() => { 
          setShowSuccess(false); 
          router.replace('/(auth)/login'); 
        }}
        onClose={() => setShowSuccess(false)}
      />
    </Animated.View>
  );
}
