import React, { useEffect, useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { View, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { Typography } from '../../../components/primitives/Typography';
import TagChip from '../../../components/primitives/TagChip';
import { getAnnouncement, Announcement } from '../../../services/announcements';
import { formatRelative, formatAbsolute } from '../../../utils/relative-time';

interface DetailState {
  item: Announcement | null;
  loading: boolean;
  error: string | null;
}

export default function AnnouncementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [state, setState] = useState<DetailState>({ item: null, loading: true, error: null });

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setState(s => ({ ...s, loading: true, error: null }));
      const data = await getAnnouncement(id);
      setState({ item: data, loading: false, error: null });
    } catch (e: any) {
      setState({ item: null, loading: false, error: e?.message || 'Failed to load announcement' });
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (state.loading) {
    return (
      <View className="flex-1 items-center justify-center">
        <ActivityIndicator />
        {state.error && <Typography className="text-red-500 mt-3">{state.error}</Typography>}
      </View>
    );
  }

  if (state.error) {
    return (
      <View className="flex-1 items-center justify-center px-6">
        <Typography className="text-red-500 mb-4">{state.error}</Typography>
        <Pressable onPress={load} className="px-4 py-2 bg-primary-600 rounded">
          <Typography className="text-white">Retry</Typography>
        </Pressable>
      </View>
    );
  }

  if (!state.item) {
    return (
      <View className="flex-1 items-center justify-center">
        <Typography>No announcement found.</Typography>
      </View>
    );
  }

  const { title, body, created_at, tags } = state.item;

  const nav: any = useNavigation();
  const handleBack = () => {
    try {
      if (nav?.canGoBack?.()) {
        router.back();
      } else {
        router.replace('/announcements');
      }
    } catch {
      router.replace('/announcements');
    }
  };

  return (
    <ScrollView className="flex-1 px-5 pt-6" contentContainerStyle={{ paddingBottom: 48 }}>
      <Pressable accessibilityRole="button" onPress={handleBack} className="mb-4">
        <Typography className="text-primary-600">Back</Typography>
      </Pressable>
      <Typography variant="headingLg" className="mb-2">{title}</Typography>
  <Typography variant="bodySmMuted" className="mb-4">{formatRelative(created_at)} • {formatAbsolute(created_at)}</Typography>
      {tags && tags.length > 0 && (
        <View className="flex-row flex-wrap mb-4">
          {tags.map(t => <TagChip key={t} label={t} />)}
        </View>
      )}
      <Typography className="leading-6">{body}</Typography>
    </ScrollView>
  );
}
