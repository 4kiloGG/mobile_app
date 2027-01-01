import React, { useState, useRef } from 'react';
import { Pressable, Alert, Animated, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { 
  PendingApprovalError, 
  EmailNotVerifiedError, 
  AccountRejectedError, 
  AccountDisabledError 
} from '../../services/auth';
import { LightStatusBar } from '@/components/primitives/LightStatusBar';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import ModalNotice from '@/components/primitives/ModalNotice';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEntranceAnimations } from '@/hooks/useEntranceAnimations';
import { AuthHero } from '@/components/composite/auth/AuthHero';
import { AuthFormContainer } from '@/components/composite/auth/AuthFormContainer';
import { LoginForm } from '@/components/forms/LoginForm';
// import { LinearGradient } from 'expo-linear-gradient';
// import TextField from '../../components/primitives/TextField';
// import Button from '../../components/primitives/Button';
// import SocialButton from '../../components/primitives/SocialButton';
// import { loginSchema } from '../../schemas/auth';

const illustration = require('../../assets/images/splash-icon.png');
export default function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [showConfirmNotice, setShowConfirmNotice] = useState(false);
  const [showEmailVerificationNotice, setShowEmailVerificationNotice] = useState(false);
  const [showForgotPasswordNotice, setShowForgotPasswordNotice] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  
  // Animation hook
  const animations = useEntranceAnimations();
  const backgroundParallax = useRef(new Animated.Value(0)).current;

  // Handlers
  const handleLogin = async (email: string, password: string) => {
    setLoading(true);
    try {
      const res = await signIn(email, password);
      if (!res.profile_complete) {
        router.replace('/(onboarding)/complete-profile');
      } else {
        router.replace('/(main)');
      }
    } catch (e: any) {
      if (e instanceof EmailNotVerifiedError) {
        // Show email verification notice
        setShowEmailVerificationNotice(true);
        return;
      }
      
      if (e instanceof PendingApprovalError) {
        // Redirect to pending approval screen
        router.replace('/(auth)/pending-approval');
        return;
      }
      
      if (e instanceof AccountRejectedError) {
        Alert.alert('Account Rejected', e.message || 'Your account registration was rejected. Please contact support.');
        return;
      }
      
      if (e instanceof AccountDisabledError) {
        Alert.alert('Account Disabled', e.message || 'Your account is disabled. Please contact support.');
        return;
      }
      
      // Handle other errors (invalid credentials, etc.)
      const msg = e.message || '';
      if (/confirm/i.test(msg) || /not.*confirm/i.test(msg) || /email.*verify/i.test(msg)) {
        setShowConfirmNotice(true);
      } else {
        Alert.alert('Login Failed', msg || 'Error logging in');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = () => {
    setShowForgotPasswordNotice(true);
  };

  // Parallax effect for background
  const handleScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { y: backgroundParallax } } }],
    { useNativeDriver: false }
  );

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1, backgroundColor: colors.surface }}
    >
      <LightStatusBar />
      
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Hero Section */}
        <AuthHero
          title="Welcome Back"
          subtitle="Continue your learning journey"
          illustration={illustration}
          heroAnim={animations.heroAnim}
          logoScale={animations.logoScale}
          logoRotate={animations.logoRotate}
          backgroundParallax={backgroundParallax}
        />

        {/* Form Section */}
        <AuthFormContainer
          title="Sign In"
          subtitle="Welcome back! Please sign in to your account"
          fadeAnim={animations.fadeAnim}
          slideAnim={animations.slideAnim}
          formAnim={animations.formAnim}
        >
          {/* Login Form */}
          <LoginForm
            onSubmit={handleLogin}
            onForgotPassword={handleForgotPassword}
            loading={loading}
            animationValue={animations.formFieldsAnim}
          />

          {/* Sign Up Link - 24px spacing after CTA */}
          <Pressable
            cssInterop={false}
            onPress={() => router.push('/(auth)/registration')}
            style={({ pressed }) => ({
              alignItems: 'center',
              paddingVertical: 8,
              transform: [{ scale: pressed ? 0.98 : 1 }],
            })}
          >
            <Typography 
              variant="bodySmMuted" 
              style={{ 
                textAlign: 'center',
                color: colors.textMuted,
                lineHeight: 20,
              }}
            >
              Don't have an account?{' '}
              <Typography 
                style={{ 
                  color: colors.primary,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Create Account
              </Typography>
            </Typography>
          </Pressable>
        </AuthFormContainer>
      </ScrollView>
      
      <ModalNotice
        open={showConfirmNotice}
        title="Confirm your email"
        message="Your email is not confirmed yet. Please verify via the link we sent to your inbox."
        confirmLabel="Got it"
        onConfirm={() => setShowConfirmNotice(false)}
        onClose={() => setShowConfirmNotice(false)}
      />
      
      <ModalNotice
        open={showEmailVerificationNotice}
        title="Email Not Verified"
        message="Please check your inbox and click the verification link to activate your account, then try logging in again."
        confirmLabel="Got it"
        onConfirm={() => setShowEmailVerificationNotice(false)}
        onClose={() => setShowEmailVerificationNotice(false)}
      />

      <ModalNotice
        open={showForgotPasswordNotice}
        title="Password Reset"
        message="Self-service password reset is not enabled in the app yet. Please contact a Gibi Gubae administrator with your @aau.edu.et email to reset your password."
        confirmLabel="Got it"
        onConfirm={() => setShowForgotPasswordNotice(false)}
        onClose={() => setShowForgotPasswordNotice(false)}
      />
    </KeyboardAvoidingView>
  );
}