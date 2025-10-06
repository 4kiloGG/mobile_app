import React from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';

export default function MoreScreen() {
  const { colors } = useThemeTokens();
  const router = useRouter();

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">More</Typography>

      <Card className="mb-4" padded>
        <Pressable
          onPress={() => router.push('/(main)/more/settings')}
          accessibilityRole="button"
          android_ripple={{ color: colors.forest ?? '#00000010' }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Settings</Typography>
              <Typography variant="bodySmMuted">Appearance, account, & app preferences</Typography>
            </View>
            <Typography variant="bodySmMuted">{'›'}</Typography>
          </View>
        </Pressable>
      </Card>

      <Card className="mb-4" padded>
        <Pressable
          onPress={() => router.push('/(main)/more/resources')}
          accessibilityRole="button"
          android_ripple={{ color: colors.forest ?? '#00000010' }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Resources</Typography>
              <Typography variant="bodySmMuted">Academic, religious files, and chants</Typography>
            </View>
            <Typography variant="bodySmMuted">{'›'}</Typography>
          </View>
        </Pressable>
      </Card>

      <Card className="mb-4" padded>
        <Pressable
          onPress={() => router.push('/(main)/more/push-test')}
          accessibilityRole="button"
          android_ripple={{ color: colors.forest ?? '#00000010' }}
        >
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Push Notification Test</Typography>
              <Typography variant="bodySmMuted">Test Expo push notifications system</Typography>
            </View>
            <Typography variant="bodySmMuted">{'›'}</Typography>
          </View>
        </Pressable>
      </Card>

      <Card padded>
        <Typography variant="bodySmMuted">More settings & features coming soon.</Typography>
      </Card>
    </ScrollView>
  );
}
