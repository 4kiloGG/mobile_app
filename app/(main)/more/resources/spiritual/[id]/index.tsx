import React, { useEffect, useState, useMemo } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, getSignedDownloadUrl } from '@/services/resources';
import { on } from '@/utils/events';
import InlineYouTube from '@/components/media/InlineYouTube';

export default function SpiritualDetailIndex() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchDetail = () => {
    if (!id) return;
    setLoading(true);
    getResource(String(id), token || undefined)
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchDetail(); }, [id, token]);

  useEffect(() => {
    const off = on('resource.changed', () => fetchDetail());
    return off;
  }, [id, token]);

  const openAsset = async (asset: any) => {
    try {
      const { url } = await getSignedDownloadUrl(String(id), asset.id, token || undefined);
      // Keep asset opening external; these are documents/images.
      // Could embed images later if needed.
      // Using window.open on web via Linking fallback is possible; for now rely on WebBrowser for native only.
      // Deliberately not importing WebBrowser to avoid confusion with inline video player.
    } catch {}
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      {loading ? <ActivityIndicator color={colors.forest || '#111'} /> : null}
      {data ? (
        <View style={{ gap: 12 }}>
          <Typography variant="headingLg" className="font-inter-semibold">{data.title}</Typography>
          {data.author || data.year ? <Typography variant="bodySmMuted">{data.author} {data.year ? `• ${data.year}` : ''}</Typography> : null}
          {data.media_url ? (
            <InlineYouTube url={data.media_url} />
          ) : null}
          {data.description ? <Typography>{data.description}</Typography> : null}
          {Array.isArray(data.assets) && data.assets.length > 0 ? (
            <View style={{ marginTop: 8 }}>
              <Typography className="mb-2 font-inter-semibold">Files</Typography>
              {data.assets.map((a: any) => {
                const k = String(a.kind || '').toLowerCase();
                const icon = k === 'image' ? '🖼️' : '📄';
                const tintBg = k === 'pdf' ? '#FEE2E2' : k === 'doc' ? '#E0E7FF' : '#ECFDF5';
                const label = k === 'pdf' ? 'PDF document' : k === 'doc' ? 'Document' : 'Image';
                return (
                  <Pressable
                    key={a.id}
                    onPress={() => openAsset(a)}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: 14,
                      borderRadius: 12,
                      backgroundColor: colors.surface || '#fff',
                      borderWidth: 1,
                      borderColor: colors.forest || '#E5E7EB',
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <View
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 18,
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: tintBg,
                        }}
                      >
                        <Typography>{icon}</Typography>
                      </View>
                      <View style={{ marginLeft: 12, maxWidth: '70%' }}>
                        <Typography className="font-inter-semibold">{label}</Typography>
                        <Typography variant="bodySmMuted">{a.mime || 'Tap to open'}</Typography>
                      </View>
                    </View>
                    <Typography className="text-blue-600">Open →</Typography>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}
