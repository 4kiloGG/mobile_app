import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function ResourcesScreen() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { isAdmin } = useAuth();

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">Resources</Typography>

      <Card className="mb-2" padded>
        <Pressable onPress={() => router.push({pathname: '/(main)/more/resources/academic' } as any)} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Academic Files</Typography>
              <Typography variant="bodySmMuted">Books, exam papers, other materials</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>
      {/* Removed outer Add academic resource button; use inner Add within category */}

      <Card className="mb-2" padded>
        <Pressable onPress={() => router.push({pathname: '/(main)/more/resources/spiritual' } as any)} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Religious Files</Typography>
              <Typography variant="bodySmMuted">Spiritual books and documents</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>
      {/* Removed outer Add religious file button; use inner Add within category */}

      <Card className="mb-2" padded>
        <Pressable onPress={() => router.push({pathname: '/(main)/more/resources/songs' } as any)} android_ripple={{ color: colors.forest ?? '#00000010' }}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">Orthodox Chants</Typography>
              <Typography variant="bodySmMuted">YouTube/audio links with lyrics</Typography>
            </View>
            <Typography variant="bodySmMuted">›</Typography>
          </View>
        </Pressable>
      </Card>
      {/* Removed outer Add chant button; use inner Add within category */}
    </ScrollView>
  );
}
