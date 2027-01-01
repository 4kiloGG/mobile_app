
import React, { useRef } from 'react';
import { Pressable, Animated, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { LightStatusBar } from '@/components/primitives/LightStatusBar';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEntranceAnimations } from '@/hooks/useEntranceAnimations';
import { AuthHero } from '@/components/composite/auth/AuthHero';
import { AuthFormContainer } from '@/components/composite/auth/AuthFormContainer';
import RegistrationForm from '@/components/forms/RegistrationForm';

const illustration = require('../../assets/images/splash-icon.png');

export default function RegistrationScreen() {
  const router = useRouter();
  const { colors } = useThemeTokens();
  
  // Animation hook
  const animations = useEntranceAnimations();
  const backgroundParallax = useRef(new Animated.Value(0)).current;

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
          {/* Registration Form */}
          <RegistrationForm
            animationValue={animations.formFieldsAnim}
          />

          {/* Sign In Link - 24px spacing after CTA */}
          <Pressable
            cssInterop={false}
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
