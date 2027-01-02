import React, { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

import { LoadError } from '@/components/composite/LoadError';
import InlineYouTube from '@/components/media/InlineYouTube';
import { Button } from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useResource } from '@/hooks/useResource';
import { getSignedDownloadUrl } from '@/services/resources';
import { errorMessage } from '@/utils/error-message';

export default function SongDetailIndex() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const { data, error, isLoading, isFetching, refetch } = useResource(String(id ?? ''));
  const horizontalPad = spacing?.[4] ?? 16;

  const openLink = async (url: string) => {
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {}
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
        if (seg.length >= 2 && (seg[0] === 'shorts' || seg[0] === 'embed' || seg[0] === 'live')) {
          return seg[1];
        }
      }
    } catch {}
    return null;
  };

  const youTubeId = useMemo(() => getYouTubeId(data?.media_url), [data?.media_url]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={data?.title || 'Orthodox Chant'}
        subtitle="Audio, video & lyrics"
        icon="musical-notes-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 72 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={Boolean(isFetching && !isLoading)}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isLoading && !data ? <ListSkeleton count={3} /> : null}
        {!data && error ? (
          <LoadError message={errorMessage(error, 'Failed to load.')} onRetry={() => void refetch()} />
        ) : null}
        {data ? (
          <View style={{ gap: 12 }}>
            <Typography variant="headingMd" style={{ color: colors.charcoal }}>
              {data.title}
            </Typography>
            {youTubeId ? (
              <InlineYouTube url={data.media_url} />
            ) : data.media_url ? (
              <Button
                title="Open link"
                variant="solid"
                fullWidth
                onPress={() => void openLink(data.media_url)}
              />
            ) : null}
            {youTubeId && data.media_url ? (
              <Button
                title="Open in YouTube"
                variant="outline"
                fullWidth
                onPress={() => void openLink(data.media_url)}
              />
            ) : null}
            {data.lyrics_text ? (
              <Card padded style={{ gap: 8, borderWidth: 1, borderColor: colors.borderSubtle }}>
                <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                  Lyrics
                </Typography>
                <Typography variant="body" style={{ color: colors.charcoal }}>
                  {data.lyrics_text}
                </Typography>
              </Card>
            ) : null}
            {Array.isArray(data.assets) && data.assets.length > 0 ? (
              <View style={{ gap: 8, marginTop: 4 }}>
                <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                  Files
                </Typography>
                {data.assets.map((a: any) => {
                  const k = String(a.kind || '').toLowerCase();
                  const icon: keyof typeof Ionicons.glyphMap =
                    k === 'image' ? 'image-outline' : 'document-text-outline';
                  const label = k === 'pdf' ? 'PDF document' : k === 'doc' ? 'Document' : 'Image';
                  return (
                    <Card
                      key={a.id}
                      padded={false}
                      style={{ overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle }}
                    >
                      <Pressable
                        cssInterop={false}
                        accessibilityRole="button"
                        accessibilityLabel={`Open ${label}`}
                        android_ripple={{ color: colors.surfacePressed }}
                        onPress={() => void openAsset(a)}
                        style={({ pressed }) => ({
                          flexDirection: 'row',
                          alignItems: 'center',
                          minHeight: 64,
                          paddingHorizontal: 14,
                          paddingVertical: 12,
                          gap: 12,
                          backgroundColor: pressed ? colors.surfaceHover : 'transparent',
                        })}
                      >
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            backgroundColor: `${colors.primary}18`,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Ionicons name={icon} size={20} color={colors.primary} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                            {label}
                          </Typography>
                          <Typography variant="bodySmMuted">{a.mime || 'Tap to open'}</Typography>
                        </View>
                        <Ionicons name="open-outline" size={18} color={colors.primary} />
                      </Pressable>
                    </Card>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
