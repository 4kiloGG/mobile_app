import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useRouter } from 'expo-router';

export default function ResourcesScreen() {
  const { colors } = useThemeTokens();
  const router = useRouter();

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">Resources</Typography>

      <Card className="mb-4" padded>
        <Pressable onPress={() => router.push({ pathname: '/(main)/more/resources/academic' })} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Academic Files</Typography>
              <Typography variant="bodySmMuted">Books, exam papers, other materials</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>

      <Card className="mb-4" padded>
        <Pressable onPress={() => router.push({ pathname: '/(main)/more/resources/spiritual' })} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Religious Files</Typography>
              <Typography variant="bodySmMuted">Spiritual books and documents</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>

      <Card className="mb-4" padded>
        <Pressable onPress={() => router.push({ pathname: '/(main)/more/resources/songs' })} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Orthodox Chants</Typography>
              <Typography variant="bodySmMuted">YouTube/audio links with lyrics</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>
    </ScrollView>
  );
}
