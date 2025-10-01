
import React, { useState, useRef } from 'react';
import { Pressable, Alert, Animated, ScrollView, KeyboardAvoidingView, Platform, StatusBar } from 'react-native';
import { useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEntranceAnimations } from '@/hooks/useEntranceAnimations';
import { AuthHero } from '@/components/composite/auth/AuthHero';
import { AuthFormContainer } from '@/components/composite/auth/AuthFormContainer';
import { SocialLoginButtons } from '@/components/composite/auth/SocialLoginButtons';
import { AuthDivider } from '@/components/composite/auth/AuthDivider';
import RegistrationForm from '@/components/forms/RegistrationForm';
import { registerStudent } from '@/services/registration'

const illustration = require('../../assets/images/splash-icon.png');

export default function RegistrationScreen() {
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { colors } = useThemeTokens();
  
  // Animation hook
  const animations = useEntranceAnimations();
  const backgroundParallax = useRef(new Animated.Value(0)).current;

  // Handlers
  const handleRegistration = async (firstName: string, lastName: string, email: string, password: string) => {
    setLoading(true);
    try {
      const data = {
        first_name: firstName, 
        last_name: lastName,
        email: email,
        password: password
      }
      await registerStudent(data);
    } catch (e: any) {
      Alert.alert('Registration Failed', e.message || 'Error creating account');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = (provider: 'google' | 'facebook') => {
    // TODO: Implement social login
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
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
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
          title="Join Us Today"
          subtitle="Create your account and start your journey"
          illustration={illustration}
          heroAnim={animations.heroAnim}
          logoScale={animations.logoScale}
          logoRotate={animations.logoRotate}
          backgroundParallax={backgroundParallax}
        />

        {/* Form Section */}
        <AuthFormContainer
          title="Create Account"
          subtitle="Fill in your details to get started"
          fadeAnim={animations.fadeAnim}
          slideAnim={animations.slideAnim}
          formAnim={animations.formAnim}
        >
          {/* Social Login */}
          <SocialLoginButtons
            onGooglePress={() => handleSocialLogin('google')}
            onFacebookPress={() => handleSocialLogin('facebook')}
            animationValue={animations.socialButtonsAnim}
          />

          {/* Divider */}
          <AuthDivider
            text="or create account with email"
            animationValue={animations.socialButtonsAnim}
          />

          {/* Registration Form */}
          <RegistrationForm
            onSubmit={handleRegistration}
            loading={loading}
            animationValue={animations.formFieldsAnim}
          />

          {/* Sign In Link - 24px spacing after CTA */}
          <Pressable 
            onPress={() => router.push('/(auth)/login')}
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
              Already have an account?{' '}
              <Typography 
                style={{ 
                  color: colors.primary,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Sign In
              </Typography>
            </Typography>
          </Pressable>
        </AuthFormContainer>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
