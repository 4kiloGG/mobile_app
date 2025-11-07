import React from 'react';
import { View, Switch, ScrollView, Pressable } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useRouter } from 'expo-router';

export default function SettingsScreen() {
  const { mode, toggleMode, colors } = useThemeTokens();
  const router = useRouter();

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">Settings</Typography>

      <Card className="mb-4" padded>
        <View className="flex-row items-center justify-between">
          <View>
            <Typography className="font-inter-semibold">Dark Mode</Typography>
            <Typography variant="bodySmMuted">Toggle appearance theme</Typography>
          </View>
          <Switch value={mode === 'dark'} onValueChange={toggleMode} accessibilityLabel="Toggle dark mode" />
        </View>
      </Card>

      <Pressable onPress={() => router.push('/(main)/more/settings/notifications/index')} android_ripple={{ color: colors.forest ?? '#00000010'} }>
          <Card className="mb-4" padded>
            <View>
              <Typography className="font-inter-semibold">Notification Preferences</Typography>
              <Typography variant="bodySmMuted">Manage your notification channels and categories</Typography>
            </View>
          </Card>
        </Pressable>

      {/* ...existing code for other settings sections (if any) */}
    </ScrollView>
  );
}
