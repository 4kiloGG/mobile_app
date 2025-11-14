import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View, Pressable, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, getSignedDownloadUrl } from '@/services/resources';
import { on } from '@/utils/events';
import * as WebBrowser from 'expo-web-browser';
import InlineYouTube from '@/components/media/InlineYouTube';

export default function SongDetailIndex() {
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

  const openLink = async (url: string) => {
    try { await WebBrowser.openBrowserAsync(url); } catch {}
  };

  const openAsset = async (asset: any) => {
    try {
      const { url } = await getSignedDownloadUrl(String(id), asset.id, token || undefined);
      await WebBrowser.openBrowserAsync(url);
    } catch {}
  };

  const getYouTubeId = (url?: string | null): string | null => {
    if (!url) return null;
    try {
      const u = new URL(url);
      const host = u.hostname.replace(/^www\./, '');
      if (host === 'youtu.be') {
        const seg = u.pathname.split('/').filter(Boolean);
        return seg[0] || null;
      }
      if (host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
        if (u.pathname.startsWith('/watch')) {
          return u.searchParams.get('v');
        }
        const seg = u.pathname.split('/').filter(Boolean);
        // e.g. /shorts/{id} or /embed/{id}
        if (seg.length >= 2 && (seg[0] === 'shorts' || seg[0] === 'embed' || seg[0] === 'live')) {
          return seg[1];
        }
      }
    } catch {}
    return null;
  };

  const youTubeId = useMemo(() => getYouTubeId(data?.media_url), [data?.media_url]);
  const youTubeEmbedUrl = youTubeId ? `https://www.youtube.com/watch?v=${youTubeId}` : null;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      {loading ? <ActivityIndicator color={colors.forest || '#111'} /> : null}
      {data ? (
        <View style={{ gap: 12 }}>
          <Typography variant="headingLg" className="font-inter-semibold">{data.title}</Typography>
          {youTubeId ? (
            <InlineYouTube url={data.media_url} />
          ) : data.media_url ? (
            <Pressable onPress={() => openLink(data.media_url)} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8 }}>
              <Typography className="text-white">Open link</Typography>
            </Pressable>
          ) : null}
          {youTubeId && data.media_url ? (
            <Pressable onPress={() => openLink(data.media_url)} style={{ paddingVertical:10, alignItems:'center', backgroundColor: colors.surface || '#fff', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
              <Typography className="text-blue-600">Open in YouTube ↗</Typography>
            </Pressable>
          ) : null}
          {data.lyrics_text ? (
            <View style={{ backgroundColor: colors.surface || '#fff', borderRadius:12, padding:16, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
              <Typography className="font-inter-semibold mb-2">Lyrics</Typography>
              <Typography>{data.lyrics_text}</Typography>
            </View>
          ) : null}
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
