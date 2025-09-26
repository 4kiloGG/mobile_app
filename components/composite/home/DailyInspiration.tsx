import React from 'react';
import { View } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface DailyInspirationProps {
  verse?: string;
  reference?: string;
}

export const DailyInspiration: React.FC<DailyInspirationProps> = ({
  verse = "Be strong and courageous. Do not be afraid; do not be discouraged, for the Lord your God will be with you wherever you go.",
  reference = "Joshua 1:9"
}) => {
  const { colors, mode } = useThemeTokens();

  return (
    <View style={{ paddingHorizontal: 20, marginBottom: 48 }}>
      <View style={{
        borderRadius: 20,
        padding: 20,
        backgroundColor: colors.primary,
        shadowColor: colors.shadowTint,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 15,
        elevation: 10,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: colors.surface + '30',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Typography style={{ fontSize: 18 }}>📖</Typography>
          </View>
          <Typography 
            variant="headingSm" 
            style={{ 
              color: colors.surface, 
              fontFamily: 'Inter_700Bold',
              flex: 1,
            }}
          >
            Daily Inspiration
          </Typography>
        </View>
        
        <Typography 
          variant="bodySm" 
          style={{ 
            color: colors.surface + 'E6', 
            marginBottom: 16,
            lineHeight: 22,
          }}
        >
          "{verse}"
        </Typography>
        
        <Typography 
          variant="bodyXs" 
          style={{ 
            color: colors.surface + 'B3', 
            fontStyle: 'italic',
          }}
        >
          {reference}
        </Typography>
        
        <View style={{ 
          flexDirection: 'row', 
          gap: 12, 
          marginTop: 16,
        }}>
          <View style={{ 
            flex: 1, 
            height: 6, 
            backgroundColor: colors.surface + '4D', 
            borderRadius: 3,
          }} />
          <View style={{ 
            flex: 1, 
            height: 6, 
            backgroundColor: colors.surface + '33', 
            borderRadius: 3,
          }} />
          <View style={{ 
            flex: 1, 
            height: 6, 
            backgroundColor: colors.surface + '1A', 
            borderRadius: 3,
          }} />
        </View>
      </View>
    </View>
  );
};

export default DailyInspiration;