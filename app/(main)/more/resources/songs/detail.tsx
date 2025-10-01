import React, { useEffect, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, getSignedDownloadUrl } from '@/services/resources';
import * as WebBrowser from 'expo-web-browser';

export default function SongsDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getResource(String(id), token || undefined)
      .then(setData)
      .finally(() => setLoading(false));
  }, [id, token]);

  const openLink = async (url: string) => {
    try { await WebBrowser.openBrowserAsync(url); } catch {}
  };

  const openAsset = async (asset: any) => {
    try {
      const { url } = await getSignedDownloadUrl(String(id), asset.id, token || undefined);
      await WebBrowser.openBrowserAsync(url);
    } catch {}
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      {loading ? <ActivityIndicator color={colors.forest || '#111'} /> : null}
      {data ? (
        <View style={{ gap: 12 }}>
          <Typography variant="headingLg" className="font-inter-semibold">{data.title}</Typography>
          {data.media_url ? (
            <Pressable onPress={() => openLink(data.media_url)} style={{ paddingVertical:10 }}>
              <Typography className="text-blue-500">Open link</Typography>
            </Pressable>
          ) : null}
          {data.lyrics_text ? <Typography>{data.lyrics_text}</Typography> : null}
          {Array.isArray(data.assets) && data.assets.length > 0 ? (
            <View style={{ marginTop: 8 }}>
              <Typography className="mb-2 font-inter-semibold">Files</Typography>
              {data.assets.map((a: any) => (
                <Pressable key={a.id} onPress={() => openAsset(a)} style={{ paddingVertical:10 }}>
                  <Typography className="text-blue-500">{a.kind?.toUpperCase()} • {a.mime || 'Download'}</Typography>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
