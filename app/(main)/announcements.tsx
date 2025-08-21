import React, { useEffect, useState, useCallback } from 'react';
import { View, FlatList, RefreshControl, ActivityIndicator, Pressable } from 'react-native';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import { listAnnouncements, AnnouncementSummary } from '../../services/announcements';

interface State {
  items: AnnouncementSummary[];
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  nextCursor: string | null;
  loadingMore: boolean;
}

export default function AnnouncementsScreen() {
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
    <Card className="mb-3">
      <Typography variant="body" className="font-semibold mb-1">{item.title}</Typography>
      <Typography variant="bodySmMuted" className="text-gray-500">{new Date(item.created_at).toLocaleString()}</Typography>
    </Card>
  );

  if (state.loading && !state.refreshing && state.items.length === 0) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
        {state.error ? <Typography className="mt-3 text-red-500">{state.error}</Typography> : null}
      </View>
    );
  }

  return (
    <FlatList
      className="flex-1 px-5 pt-6"
      data={state.items}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      refreshControl={<RefreshControl refreshing={state.refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<Typography variant="headingLg" className="mb-4">Announcements</Typography>}
      ListEmptyComponent={!state.loading ? (
        <Card><Typography>No announcements yet.</Typography></Card>
      ) : null}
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
