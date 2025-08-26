import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, RefreshControl, Pressable, View } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';
import { eventsEvents } from '@/services/events/eventsLive';
import { formatRelativeTime } from '@/utils/relative-time';
import Skeleton from '@/components/primitives/Skeleton';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';

export default function EventsScreen() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null | undefined>(null);
  const router = useRouter();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await listUpcomingEvents({ days: 30, limit: 10 });
      setEvents(resp.items);
      setNextCursor(resp.next_cursor || null);
    } catch (e) {
      console.warn('Failed to load events', e);
    } finally {
      setLoading(false);
    }
  }, []);
  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const resp = await listUpcomingEvents({ days: 30, limit: 10, cursor: nextCursor });
      setEvents(prev => [...prev, ...resp.items]);
      setNextCursor(resp.next_cursor || null);
    } catch (e) {
      console.warn('Failed to load more events', e);
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore]);
  useEffect(() => { load(); }, [load]);
  // Live updates (optimistic)
  useEffect(() => {
    function onCreated(ev: EventSummary) { setEvents(prev => [ev, ...prev]); }
    function onUpdated(ev: EventSummary) { setEvents(prev => prev.map(p => p.id === ev.id ? ev : p)); }
    function onDeleted(id: string) { setEvents(prev => prev.filter(p => p.id !== id)); }
    eventsEvents.on('created', onCreated); eventsEvents.on('updated', onUpdated); eventsEvents.on('deleted', onDeleted);
    return () => { eventsEvents.off('created', onCreated); eventsEvents.off('updated', onUpdated); eventsEvents.off('deleted', onDeleted); };
  }, []);

  const { colors } = useThemeTokens();
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:92 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>      
      <View style={{ flexDirection:'row', alignItems:'center', marginBottom:16 }}>
        <Typography variant="headingLg" style={{ flex:1 }}>Events</Typography>
        {isAdmin && (
          <Pressable
            accessibilityLabel="Create Event"
            onPress={() => router.push('/events/create' as any)}
            style={{ paddingHorizontal:14, paddingVertical:10, borderRadius:14, backgroundColor: colors.primary }}
          >
            <Typography style={{ color:'#fff', fontWeight:'600' }}>Create</Typography>
          </Pressable>
        )}
      </View>
      {loading && events.length === 0 && (
        <Card className="mb-3 p-4">
          <Skeleton height={20} className="mb-3" />
          <Skeleton height={14} width={180} className="mb-2" />
          <Skeleton height={14} width={140} />
        </Card>
      )}
      {events.length === 0 && !loading && (
        <Card className="mb-3"><Typography>No upcoming events.</Typography></Card>
      )}
      {events.map(ev => (
        <Pressable key={ev.id} onPress={() => router.push(`/events/${ev.id}` as any)}>
          <Card className="mb-3">
            <Typography variant="body" className="font-inter-semibold text-base mb-1">{ev.title}</Typography>
            {ev.starts_at && (
              <Typography variant="bodySmMuted" className="mb-1">
                {formatRelativeTime(ev.starts_at)} • {new Date(ev.starts_at).toLocaleString()}
              </Typography>
            )}
            {ev.location && <Typography variant="bodySm" className="mb-1">📍 {ev.location}</Typography>}
            {ev.description && <Typography variant="bodySm" numberOfLines={3}>{ev.description}</Typography>}
          </Card>
        </Pressable>
      ))}
      {nextCursor && !loading && (
        <Pressable onPress={loadMore} className="py-3 items-center">
          <Typography className="text-primary-600">{loadingMore ? 'Loading…' : 'Load more'}</Typography>
        </Pressable>
      )}
      {isAdmin && (
        <Pressable
          onPress={() => router.push('/events/create' as any)}
          style={{ position:'absolute', right:24, bottom:24, backgroundColor: colors.primary, borderRadius:28, paddingHorizontal:20, paddingVertical:14, elevation:4 }}
          accessibilityLabel="Create Event"
        >
          <Typography style={{ color:'#fff', fontWeight:'600' }}>＋ Event</Typography>
        </Pressable>
      )}
    </ScrollView>
  );
}
