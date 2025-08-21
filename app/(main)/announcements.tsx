import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import TagChip from '../../components/primitives/TagChip';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import Skeleton from '../../components/primitives/Skeleton';
import { listAnnouncements, AnnouncementSummary } from '../../services/announcements';
import { formatRelative } from '../../utils/relative-time';

interface State {
  items: AnnouncementSummary[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  nextCursor: string | null;
  loadingMore: boolean;
}

export default function AnnouncementsScreen() {
  const router = useRouter();
  const [state, setState] = useState<State>({
    items: [],
    loading: true,
    refreshing: false,
    error: null,
    nextCursor: null,
    loadingMore: false,
  });

  const fetchData = useCallback(async (cursor?: string, append = false) => {
    try {
      if (!append) setState(s => ({ ...s, loading: !s.refreshing && !cursor, error: null }));
      if (append) setState(s => ({ ...s, loadingMore: true }));
      const res = await listAnnouncements({ limit: 20, cursor });
      setState(s => ({
        ...s,
        loading: false,
        loadingMore: false,
        refreshing: false,
        error: null,
        items: append ? [...s.items, ...res.items] : res.items,
        nextCursor: res.next_cursor || null,
      }));
    } catch (e: any) {
      setState(s => ({ ...s, loading: false, loadingMore: false, refreshing: false, error: e?.message || 'Failed to load' }));
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const onRefresh = useCallback(() => {
    setState(s => ({ ...s, refreshing: true }));
    fetchData();
  }, [fetchData]);

  const loadMore = () => {
    if (!state.nextCursor || state.loadingMore) return;
    fetchData(state.nextCursor, true);
  };

  const renderItem = ({ item }: { item: AnnouncementSummary }) => (
    <Pressable
      onPress={() => router.push({ pathname: '/announcements/[id]', params: { id: item.id } })}
      accessibilityRole="button"
      accessibilityLabel={`View announcement ${item.title}`}
    >
      <Card className="mb-3">
        <Typography variant="body" className="font-semibold mb-1">{item.title}</Typography>
        {item.tags && item.tags.length > 0 && (
          <View className="flex-row flex-wrap mb-1">
            {item.tags.slice(0,3).map(t => <TagChip key={t} label={t} />)}
            {item.tags.length > 3 && <Typography variant="bodySmMuted" className="ml-1">+{item.tags.length - 3}</Typography>}
          </View>
        )}
  <Typography variant="bodySmMuted" className="text-gray-500">{formatRelative(item.created_at)}</Typography>
      </Card>
    </Pressable>
  );

  const loadingSkeletons = state.loading && state.refreshing;

  return (
    <FlatList
      className="flex-1 px-5 pt-6"
      data={state.items}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<Typography variant="headingLg" className="mb-4">Announcements</Typography>}
      ListEmptyComponent={loadingSkeletons ? (
        <View>
          {[0,1,2].map(i => (
            <Card key={i} className="mb-3 p-4">
              <Skeleton height={18} className="mb-3" />
              <Skeleton height={12} width={140} className="mb-2" />
              <Skeleton height={12} width={100} />
            </Card>
          ))}
        </View>
      ) : (
        <Card><Typography>No announcements yet.</Typography></Card>
      )}
      ListFooterComponent={
        <View className="py-6">
          {state.error && !state.loading && (
            <Pressable onPress={() => fetchData()} className="mb-3">
              <Typography className="text-red-500">Error: {state.error} (tap to retry)</Typography>
            </Pressable>
          )}
          {state.loadingMore && <ActivityIndicator />}
          {!state.loadingMore && state.nextCursor && (
            <Pressable onPress={loadMore} accessibilityRole="button" className="items-center py-2">
              <Typography className="text-primary-600">Load more</Typography>
            </Pressable>
          )}
        </View>
      }
    />
  );
}
