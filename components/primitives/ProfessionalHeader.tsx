import React from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LightStatusBar } from '@/components/primitives/LightStatusBar';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ProfessionalHeaderProps {
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  onBack?: () => void;
  rightActions?: React.ReactNode;
  children?: React.ReactNode;
}

export function ProfessionalHeader({
  title,
  subtitle,
  icon,
  onBack,
  rightActions,
  children,
}: ProfessionalHeaderProps) {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[colors.forest ?? '#03291F', colors.brandEmphasis ?? '#064434', '#0A5D47']}
      style={{
        paddingTop: insets.top + 14,
        paddingHorizontal: 20,
        paddingBottom: 20,
      }}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <LightStatusBar />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {onBack ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={onBack}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 10,
              }}
            >
              <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
            </Pressable>
          ) : null}

          <View
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}
          >
            <Ionicons name={icon} size={20} color="#FFFFFF" />
          </View>

          <View style={{ flex: 1 }}>
            <Typography
              variant="headingMd"
              accessibilityRole="header"
              numberOfLines={1}
              style={{
                color: '#FFFFFF',
                fontFamily: 'Inter_700Bold',
                fontSize: 22,
              }}
            >
              {title}
            </Typography>
            {subtitle ? (
              <Typography
                variant="bodyXs"
                numberOfLines={2}
                style={{
                  color: 'rgba(255,255,255,0.85)',
                  fontFamily: 'Inter_500Medium',
                  marginTop: 2,
                }}
              >
                {subtitle}
              </Typography>
            ) : null}
          </View>
        </View>

        {rightActions}
      </View>

      {children}
    </LinearGradient>
  );
}

export default ProfessionalHeader;
