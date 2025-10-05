import React from 'react';
import { View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface TabNavigationProps {
  tabs: Array<{
    id: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }>;
  activeTab: string;
  onTabChange: (tabId: string) => void;
}

export function TabNavigation({ tabs, activeTab, onTabChange }: TabNavigationProps) {
  const { colors } = useThemeTokens();

  return (
    <View style={{
      backgroundColor: colors.surfaceElevated,
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 12,
    }}>
      <View style={{
        flexDirection: 'row',
        backgroundColor: colors.surfaceAlt,
        borderRadius: 16,
        padding: 4,
      }}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.id}
            onPress={() => onTabChange(tab.id)}
            style={{ flex: 1 }}
          >
            {activeTab === tab.id ? (
              <LinearGradient
                colors={[colors.primary, colors.brandEmphasis]}
                style={{
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Ionicons name={tab.icon} size={20} color="white" />
                <Typography
                  variant="bodySm"
                  style={{
                    color: 'white',
                    fontFamily: 'Inter_600SemiBold',
                    marginLeft: 8,
                  }}
                >
                  {tab.label}
                </Typography>
              </LinearGradient>
            ) : (
              <View style={{
                paddingVertical: 12,
                paddingHorizontal: 16,
                borderRadius: 12,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons name={tab.icon} size={20} color={colors.textMuted} />
                <Typography
                  variant="bodySm"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                    marginLeft: 8,
                  }}
                >
                  {tab.label}
                </Typography>
              </View>
            )}
          </Pressable>
        ))}
      </View>
    </View>
  );
}