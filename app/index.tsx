import React from 'react';
import { Image, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/primitives/Button';
import { LightStatusBar } from '@/components/primitives/LightStatusBar';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

const illustration = require('../assets/images/image.png');

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors, radii, spacing } = useThemeTokens();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LightStatusBar />
      <LinearGradient
        colors={[colors.forest, colors.brandEmphasis, '#064434']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 0.55,
          alignItems: 'center',
          justifyContent: 'center',
          paddingTop: insets.top + 32,
          paddingHorizontal: spacing?.[6] ?? 24,
        }}
      >
        <Image
          source={illustration}
          resizeMode="contain"
          accessibilityLabel="Gibi Gubae logo"
          style={{ width: 240, height: 240, borderRadius: 120 }}
        />
      </LinearGradient>

      <View
        style={{
          flex: 0.45,
          marginTop: -16,
          borderTopLeftRadius: radii?.xl ?? 24,
          borderTopRightRadius: radii?.xl ?? 24,
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.borderSubtle,
          paddingHorizontal: spacing?.[6] ?? 24,
          paddingTop: spacing?.[8] ?? 32,
          paddingBottom: Math.max(insets.bottom + 16, 28),
          justifyContent: 'space-between',
        }}
      >
        <View style={{ alignItems: 'center' }}>
          <View
            style={{
              height: 5,
              width: 56,
              borderRadius: 3,
              backgroundColor: colors.borderSubtle,
              marginBottom: 20,
            }}
          />
          <Typography
            variant="headingLg"
            accessibilityRole="header"
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 12,
              fontFamily: 'Inter_700Bold',
            }}
          >
            Discover Gibi Gubae
          </Typography>
          <Typography
            variant="body"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              lineHeight: 22,
            }}
          >
            Your unified hub for students, leaders and admins. Smart, secure and beautifully simple.
          </Typography>
        </View>

        <View style={{ gap: 12 }}>
          <Button
            title="Get Started"
            variant="solid"
            size="lg"
            fullWidth
            onPress={() => router.push('/(auth)/registration')}
          />
          <Button
            title="I already have an account"
            variant="outline"
            size="md"
            fullWidth
            onPress={() => router.push('/(auth)/login')}
          />
        </View>
      </View>
    </View>
  );
}
