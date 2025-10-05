import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { DetailPageHeader } from './DetailPageHeader';

interface DetailPageErrorProps {
  gradient: [string, string];
  onBack: () => void;
  title: string;
  description: string;
  icon?: string;
}

export function DetailPageError({ 
  gradient, 
  onBack, 
  title, 
  description,
  icon = "document-outline"
}: DetailPageErrorProps) {
  const { colors } = useThemeTokens();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <DetailPageHeader
        gradient={gradient}
        onBack={onBack}
        onShare={() => {}}
      />
      
      <View style={{ 
        flex: 1, 
        alignItems: 'center', 
        justifyContent: 'center',
        paddingHorizontal: 20,
      }}>
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 2,
          borderColor: '#ef4444' + '40',
          borderStyle: 'dashed',
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: '#ef4444' + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Ionicons name={icon as any} size={40} color="#ef4444" />
          </View>
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="bodySmMuted"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              lineHeight: 20,
            }}
          >
            {description}
          </Typography>
        </View>
      </View>
    </View>
  );
}