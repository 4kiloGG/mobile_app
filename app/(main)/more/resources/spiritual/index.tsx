import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { apiGet } from '@/services/api/client';

export default function SpiritualResourcesScreen() {
  const { colors } = useThemeTokens();
  const { isAdmin, token } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    apiGet<{ items: any[] }>(`/resources?type=spiritual_book`, token || undefined)
      .then((r) => setItems(r.items || []))
      .catch(() => setItems([]));
  }, [token]);

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <View className="flex-row items-center justify-between mb-6">
        <Typography variant="headingLg" className="font-inter-semibold">Religious Files</Typography>
        {isAdmin && (
          <Pressable onPress={() => router.push('./new')}>
            <Typography className="text-blue-500">Add</Typography>
          </Pressable>
        )}
      </View>

      {items.map((it) => (
        <Card key={it.id} className="mb-3" padded>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">{it.title}</Typography>
              {it.author ? <Typography variant="bodySmMuted">{it.author} {it.year ? `• ${it.year}` : ''}</Typography> : null}
            </View>
            {isAdmin && (
              <Pressable onPress={() => router.push(`./${it.id}/edit`)}>
                <Typography className="text-blue-500">Edit</Typography>
              </Pressable>
            )}
          </View>
        </Card>
      ))}
    </ScrollView>
  );
}
