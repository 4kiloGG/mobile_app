import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { DetailPageHeader } from './DetailPageHeader';

interface DetailPageLoadingProps {
  gradient: [string, string];
  onBack: () => void;
  loadingText?: string;
}

export function DetailPageLoading({ 
  gradient, 
  onBack, 
  loadingText = "Loading..." 
}: DetailPageLoadingProps) {
  const { colors } = useThemeTokens();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailPageHeader
        gradient={gradient}
        onBack={onBack}
        onShare={() => {}}
      />
      
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Typography style={{ color: colors.textMuted, marginTop: 16 }}>
          {loadingText}
        </Typography>
      </View>
    </View>
  );
}