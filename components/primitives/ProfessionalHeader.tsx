import React from 'react';
import { View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ProfessionalHeaderProps {
  title: string;
  subtitle: string;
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
  children 
}: ProfessionalHeaderProps) {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={[colors.primary, colors.brandEmphasis, '#0A5D47']}
      style={{
        paddingTop: insets.top + 16,
        paddingHorizontal: 20,
        paddingBottom: 24,
      }}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      {/* Navigation with Icon and Title */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {onBack && (
            <Pressable
              onPress={onBack}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}
            >
              <Ionicons name="chevron-back" size={24} color="white" />
            </Pressable>
          )}
          
          {/* Icon beside title */}
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name={icon} size={20} color="white" />
          </View>
          
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingMd"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 22,
              }}
            >
              {title}
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                marginTop: 2,
              }}
            >
              {subtitle}
            </Typography>
          </View>
        </View>

        {rightActions}
      </View>

      {children}
    </LinearGradient>
  );
}