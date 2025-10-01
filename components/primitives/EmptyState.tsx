import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  const { colors } = useThemeTokens();

  return (
    <View style={{
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 40,
      paddingVertical: 60,
    }}>
      <LinearGradient
        colors={[colors.primary, colors.brandEmphasis]}
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 24,
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Ionicons name={icon} size={32} color="white" />
      </LinearGradient>

      <Typography
        variant="headingMd"
        style={{
          color: colors.charcoal,
          fontFamily: 'Inter_700Bold',
          textAlign: 'center',
          marginBottom: 8,
        }}
      >
        {title}
      </Typography>

      <Typography
        variant="bodyMd"
        style={{
          color: colors.textMuted,
          fontFamily: 'Inter_400Regular',
          textAlign: 'center',
          lineHeight: 22,
          marginBottom: 32,
        }}
      >
        {description}
      </Typography>

      {action}
    </View>
  );
}