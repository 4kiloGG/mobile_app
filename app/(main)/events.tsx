import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, RefreshControl, Pressable } from 'react-native';
import { Typography } from '../../components/primitives/Typography';
import Card from '../../components/primitives/Card';
import { listUpcomingEvents, EventSummary } from '../../services/events';
import { formatRelativeTime } from '../../utils/relative-time';
import Skeleton from '../../components/primitives/Skeleton';

export default function EventsScreen() {
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null | undefined>(null);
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

  return (
    <ScrollView className="flex-1 px-5 pt-6" refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}>      
      <Typography variant="headingLg" className="mb-4">Events</Typography>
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
        <Card key={ev.id} className="mb-3">
          <Typography variant="body" className="font-inter-semibold text-base mb-1">{ev.title}</Typography>
          {ev.starts_at && (
            <Typography variant="bodySm" className="text-gray-500 mb-1">
              {formatRelativeTime(ev.starts_at)} • {new Date(ev.starts_at).toLocaleString()}
            </Typography>
          )}
          {ev.location && <Typography variant="bodySm" className="mb-1">📍 {ev.location}</Typography>}
          {ev.description && <Typography variant="bodySm">{ev.description}</Typography>}
        </Card>
      ))}
      {nextCursor && !loading && (
        <Pressable onPress={loadMore} className="py-3 items-center">
          <Typography className="text-primary-600">{loadingMore ? 'Loading…' : 'Load more'}</Typography>
        </Pressable>
      )}
    </ScrollView>
  );
}
