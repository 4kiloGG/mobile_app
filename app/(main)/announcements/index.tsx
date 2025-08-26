import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, Pressable, ImageBackground } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import Skeleton from '@/components/primitives/Skeleton';
import { listAnnouncements, AnnouncementSummary, announcementsEvents } from '@/services/announcements/announcements';
import { useAuth } from '@/contexts/AuthContext';
import { formatRelative } from '@/utils/relative-time';
import AnnouncementCard from '@/components/cards/AnnouncementCard';

interface State { items: AnnouncementSummary[]; loading: boolean; refreshing: boolean; error: string | null; nextCursor: string | null; loadingMore: boolean; }

export default function AnnouncementsScreen() {
  const router = useRouter();
  const { colors, mode } = useThemeTokens();
  const [state, setState] = useState<State>({ items: [], loading: true, refreshing: false, error: null, nextCursor: null, loadingMore: false });
  const { user } = useAuth();

  const fetchData = useCallback(async (cursor?: string, append = false) => {
    try {
      if (!append) setState(s => ({ ...s, loading: !s.refreshing && !cursor, error: null }));
      if (append) setState(s => ({ ...s, loadingMore: true }));
      const res = await listAnnouncements({ limit: 20, cursor });
      setState(s => ({ ...s, loading: false, loadingMore: false, refreshing: false, error: null, items: append ? [...s.items, ...res.items] : res.items, nextCursor: res.next_cursor || null }));
    } catch (e: any) {
      setState(s => ({ ...s, loading: false, loadingMore: false, refreshing: false, error: e?.message || 'Failed to load' }));
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);
  useEffect(() => {
    const onUpdated = (ann: any) => setState(s => ({ ...s, items: s.items.map(i => i.id === ann.id ? { ...i, title: ann.title, tags: ann.tags, image_path: ann.image_path, image_alt: ann.image_alt, created_at: ann.created_at } : i) }));
    const onDeleted = (id: string) => setState(s => ({ ...s, items: s.items.filter(i => i.id !== id) }));
    announcementsEvents.on('updated', onUpdated); announcementsEvents.on('deleted', onDeleted);
    return () => { announcementsEvents.off('updated', onUpdated); announcementsEvents.off('deleted', onDeleted); };
  }, []);

  const onRefresh = useCallback(() => { setState(s => ({ ...s, refreshing: true })); fetchData(); }, [fetchData]);
  const loadMore = () => { if (!state.nextCursor || state.loadingMore) return; fetchData(state.nextCursor, true); };

  const hero = state.items[0];

  const renderItem = ({ item, index }: { item: AnnouncementSummary; index: number }) => {
    if (index === 0) {
      // first item already shown as hero; skip duplicate
      return null;
    }
    return (
      <Pressable onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: item.id } })} accessibilityRole="button" accessibilityLabel={`View announcement ${item.title}`}>
        <AnnouncementCard title={item.title} tags={item.tags} image_path={item.image_path || undefined} image_url={item.image_url || undefined} image_alt={item.image_alt || undefined} created_at={item.created_at} />
      </Pressable>
    );
  };

  const loadingSkeletons = state.loading && state.refreshing;

  return (
    <FlatList
      style={{ flex:1, backgroundColor: colors.bg }}
      data={state.items}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<View>
        <View className="px-5 pt-6 mb-4 flex-row justify-between items-center">
          <Typography variant="headingLg">Announcements</Typography>
          {user?.role === 'admin' && (
            <Pressable accessibilityRole="button" onPress={() => router.push('/announcements/create')}>
              <Typography className="text-primary-600">New</Typography>
            </Pressable>
          )}
        </View>
        {hero && (
          <Pressable onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: hero.id } })}>
            <View className="mb-6 mx-5 rounded-xl overflow-hidden" style={{ borderWidth:1, borderColor: mode === 'dark' ? colors.lemongrass + '40' : '#e5e7eb', backgroundColor: mode === 'dark' ? colors.surface : '#FFFFFF' }}>
              {hero.image_url || hero.image_path ? (
                <ImageBackground source={{ uri: hero.image_url || hero.image_path! }} resizeMode="cover" style={{ width: '100%', aspectRatio: 16/9, justifyContent: 'flex-end' }}>
                  <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', padding: 16 }}>
                    <Typography variant="headingLg" className="text-white mb-2">{hero.title}</Typography>
                    <Typography variant="bodySmMuted" className="text-white/80">{formatRelative(hero.created_at)}</Typography>
                  </View>
                </ImageBackground>
              ) : (
                <View className="aspect-video w-full items-center justify-center" style={{ backgroundColor: colors.surface }}>
                  <Typography variant="bodySmMuted">No Image</Typography>
                </View>
              )}
            </View>
          </Pressable>
        )}
      </View>}
      ListEmptyComponent={loadingSkeletons ? (
        <View className="px-5">
          {[0,1,2].map(i => (
            <Card key={i} className="mb-3 p-4">
              <Skeleton height={180} className="mb-3" />
              <Skeleton height={18} className="mb-3" />
              <Skeleton height={12} width={140} className="mb-2" />
              <Skeleton height={12} width={100} />
            </Card>
          ))}
        </View>
      ) : (
        <Card className="mx-5"><Typography>No announcements yet.</Typography></Card>
      )}
      ListFooterComponent={<View className="py-6 px-5">{state.error && !state.loading && (<Pressable onPress={() => fetchData()} className="mb-3"><Typography className="text-red-500">Error: {state.error} (tap to retry)</Typography></Pressable>)}{state.loadingMore && <ActivityIndicator />}{!state.loadingMore && state.nextCursor && (<Pressable onPress={loadMore} accessibilityRole="button" className="items-center py-2"><Typography className="text-primary-600">Load more</Typography></Pressable>)}</View>}
      contentContainerStyle={{ paddingBottom: 96 }}
    />
  );
}
