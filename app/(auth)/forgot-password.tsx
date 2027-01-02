import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Button from '@/components/primitives/Button';
import ProfessionalHeader from '@/components/primitives/ProfessionalHeader';
import TextField from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { passwordResetConfirmSchema } from '@/schemas/auth';
import { confirmPasswordReset, requestPasswordReset } from '@/services/auth';
import { errorMessage } from '@/utils/error-message';

type Step = 'email' | 'code' | 'done';
type Field = 'email' | 'code' | 'new_password' | 'form';

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useThemeTokens();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState(params.email ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const backToSignIn = () => router.replace('/(auth)/login');

  const sendCode = async (again = false) => {
    if (busy) return;
    const parsed = passwordResetConfirmSchema.shape.email.safeParse(email);
    if (!parsed.success) {
      setErrors({ email: 'Enter your student email' });
      return;
    }
    setErrors({});
    setNotice(null);
    setBusy(true);
    try {
      await requestPasswordReset(parsed.data);
      setEmail(parsed.data);
      setCode('');
      setStep('code');
      if (again) setNotice('If this email has an account, a new code is on its way. Use only the newest one.');
    } catch (e) {
      setErrors({ form: errorMessage(e, 'The code could not be sent. Please try again.') });
    } finally {
      setBusy(false);
    }
  };

  const savePassword = async () => {
    if (busy) return;
    const parsed = passwordResetConfirmSchema.safeParse({ email, code, new_password: password });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      parsed.error.issues.forEach(issue => { next[issue.path[0] as Field] ??= issue.message; });
      setErrors(next);
      return;
    }
    setErrors({});
    setNotice(null);
    setBusy(true);
    try {
      await confirmPasswordReset(parsed.data);
      setStep('done');
    } catch (e) {
      const tooMany = (e as { status?: number })?.status === 429;
      setErrors({
        form: tooMany
          ? 'Too many wrong codes. Wait 15 minutes, then ask for a new code.'
          : errorMessage(e, 'Your password was not changed. Please try again.'),
      });
    } finally {
      setBusy(false);
    }
  };

  const message = errors.form ?? notice;

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader title="Reset password" icon="key-outline" onBack={backToSignIn} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: insets.bottom + 32 }}
      >
        {step === 'done' ? (
          <>
            <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
              <Ionicons name="checkmark-circle-outline" size={56} color={colors.successText} />
              <Typography variant="headingSm" accessibilityRole="header">Password changed</Typography>
              <Typography variant="body" style={{ color: colors.charcoal, textAlign: 'center' }}>
                Sign in with your new password. Other phones using this account are signed out.
              </Typography>
            </View>
            <Button title="Back to Sign In" size="lg" onPress={backToSignIn} />
          </>
        ) : (
          <>
            <Typography variant="body" style={{ color: colors.charcoal }}>
              {step === 'email'
                ? 'Enter your student email, the one you sign in with. We will email you a code to choose a new password.'
                : `If ${email} has an account, we emailed it a code. It can take a few minutes; check your spam folder too.`}
            </Typography>

            {step === 'email' ? (
              <TextField
                label="Student Email"
                placeholder="name@aau.edu.et"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                error={errors.email}
              />
            ) : (
              <>
                <TextField
                  label="Code from the email"
                  placeholder="6-digit code"
                  value={code}
                  onChangeText={setCode}
                  keyboardType="number-pad"
                  autoComplete="one-time-code"
                  error={errors.code}
                />
                <TextField
                  label="New Password"
                  placeholder="At least 6 characters"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="new-password"
                  error={errors.new_password}
                  rightIcon={
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      hitSlop={12}
                      onPress={() => setShowPassword(shown => !shown)}
                    >
                      <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textMuted} />
                    </Pressable>
                  }
                />
              </>
            )}

            {message ? (
              <Typography
                variant="bodySm"
                accessibilityRole="alert"
                style={{ color: errors.form ? colors.danger : colors.charcoal }}
              >
                {message}
              </Typography>
            ) : null}

            {step === 'email' ? (
              <Button title="Send Code" size="lg" loading={busy} onPress={() => void sendCode()} />
            ) : (
              <>
                <Button title="Change Password" size="lg" loading={busy} onPress={() => void savePassword()} />
                <Button title="Send a New Code" variant="outline" disabled={busy} onPress={() => void sendCode(true)} />
                <Button title="Use a Different Email" variant="outline" disabled={busy} onPress={() => { setErrors({}); setNotice(null); setStep('email'); }} />
              </>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
