import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import CompleteProfileForm from '@/components/forms/CompleteProfileForm';
import ModalNotice from '@/components/primitives/ModalNotice';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { CompleteProfileInput } from '@/schemas/profile';
import { updateMyProfile } from '@/services/profile';

export default function CompleteProfileScreen() {
  const { token, markProfileComplete } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const { colors, radii } = useThemeTokens();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;
  const heroAnim = useRef(new Animated.Value(0)).current;
  const formAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(heroAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(formAnim, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]),
    ]);
    entrance.start();
    return () => {
      entrance.stop();
    };
  }, [fadeAnim, formAnim, heroAnim, slideAnim]);

  const handleSubmit = async (data: CompleteProfileInput) => {
    if (!token) return Alert.alert('Not authenticated');
    setSaving(true);
    try {
      const res = await updateMyProfile(token, data);
      if (res.profile_complete) {
        markProfileComplete();
        setShowDone(true);
      } else {
        Alert.alert('Still incomplete', 'Please fill all fields to continue');
      }
    } catch (e: any) {
      const code = e?.code || '';
      const msg: string = e?.message || '';
      if (code === 'batch_year_too_old' || msg.toLowerCase().includes('batch_year_too_old')) {
        Alert.alert(
          'Batch year too old',
          'The year you selected is too far in the past. Please choose a more recent batch year.',
        );
      } else {
        Alert.alert('Update failed', msg || 'Unknown error');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient
        colors={[colors.forest ?? '#03291F', colors.brandEmphasis ?? '#064434', '#0A5D47']}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ flexGrow: 1, paddingBottom: Math.max(insets.bottom, 24) }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            minHeight: 240,
            alignItems: 'center',
            justifyContent: 'center',
            paddingTop: insets.top + 32,
            paddingBottom: 48,
            paddingHorizontal: 24,
            opacity: heroAnim,
            transform: [
              {
                scale: heroAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.95, 1],
                }),
              },
            ],
          }}
        >
          <View
            style={{
              width: 92,
              height: 92,
              borderRadius: 46,
              backgroundColor: 'rgba(255,255,255,0.16)',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <View
              style={{
                width: 58,
                height: 58,
                borderRadius: 29,
                backgroundColor: colors.lemongrass ?? '#D4E157',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="person-outline" size={28} color={colors.forest ?? '#03291F'} />
            </View>
          </View>

          <Typography
            variant="headingLg"
            accessibilityRole="header"
            style={{
              color: '#FFFFFF',
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_700Bold',
            }}
          >
            Complete Your Profile
          </Typography>

          <Typography
            variant="body"
            style={{
              color: 'rgba(255,255,255,0.85)',
              textAlign: 'center',
              lineHeight: 22,
            }}
          >
            Add a few details to personalize your experience
          </Typography>
        </Animated.View>

        <Animated.View
          style={{
            flex: 1,
            marginTop: -28,
            borderTopLeftRadius: radii?.xl ?? 28,
            borderTopRightRadius: radii?.xl ?? 28,
            backgroundColor: colors.surface,
            paddingHorizontal: 24,
            paddingTop: 28,
            paddingBottom: 36,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          <View
            style={{
              height: 5,
              width: 48,
              backgroundColor: colors.borderSubtle,
              borderRadius: 3,
              alignSelf: 'center',
              marginBottom: 24,
              opacity: 0.6,
            }}
          />

          <CompleteProfileForm
            onSubmit={handleSubmit}
            loading={saving}
            animationValue={formAnim}
          />
        </Animated.View>
      </ScrollView>

      <ModalNotice
        open={showDone}
        title="Profile Complete!"
        message="Your profile is now complete and pending admin approval. You'll receive access once approved."
        confirmLabel="Continue"
        onConfirm={() => {
          setShowDone(false);
          router.replace('/(auth)/login');
        }}
        onClose={() => {
          setShowDone(false);
          router.replace('/(auth)/login');
        }}
      />
    </KeyboardAvoidingView>
  );
}
