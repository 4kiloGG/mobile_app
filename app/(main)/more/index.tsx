import React from 'react';
import { View, Switch, ScrollView } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';

export default function MoreScreen() {
  const { mode, toggleMode, colors } = useThemeTokens();
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">More</Typography>
      <Card className="mb-4" padded>
        <View className="flex-row items-center justify-between">
          <View>
            <Typography className="font-inter-semibold">Dark Mode</Typography>
            <Typography variant="bodySmMuted">Toggle appearance theme</Typography>
          </View>
          <Switch value={mode === 'dark'} onValueChange={toggleMode} accessibilityLabel="Toggle dark mode" />
        </View>
      </Card>
      <Card padded>
        <Typography variant="bodySmMuted">More settings & features coming soon.</Typography>
      </Card>
    </ScrollView>
  );
}
