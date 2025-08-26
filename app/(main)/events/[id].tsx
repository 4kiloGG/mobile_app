import { useToast } from '@/components/primitives/Toast';
import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, View, Pressable, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import EventEditor from '@/components/composite/EventEditor';
import { updateEvent, deleteEvent } from '@/services/events/eventsAdmin';
import { emitEventUpdated, emitEventDeleted } from '@/services/events/eventsLive';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';
import { formatRelativeTime } from '@/utils/relative-time';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [eventData, setEventData] = useState<EventSummary | null>(null);
  const isAdmin = user?.role === 'admin';
  const { show } = useToast();

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      // For now reuse upcoming list and find the event (API lacks dedicated get endpoint)
      const resp = await listUpcomingEvents({ days: 90, limit: 100 });
      const found = resp.items.find(e => e.id === id) || null;
      setEventData(found);
    } catch (e) {
      console.warn('Failed to load event', e);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function onUpdate(patch: any) {
    if (!token || !id) throw new Error('Not authenticated');
  const updated = await updateEvent(id, patch, token);
  setEventData(updated as any);
  emitEventUpdated(updated as any);
  show('Event updated', 'success');
    setEditing(false);
  }
  async function onDelete() {
    if (!token || !id) return;
    Alert.alert('Delete Event', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
  try { await deleteEvent(id, token); emitEventDeleted(id); router.replace('/events'); } catch (e) { console.warn('Delete failed', e); }
      }}
    ]);
  }

  if (!eventData && !loading) {
    return <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:24 }}><Typography>Event not found.</Typography></ScrollView>;
  }

  if (editing && eventData) {
    return (
      <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
        <Typography variant="headingLg" className="mb-4">Edit Event</Typography>
        <EventEditor
          initial={{ ...eventData, description: eventData.description || '' }}
          onSubmit={onUpdate}
          submitLabel="Update"
          onCancel={() => setEditing(false)}
        />
        <Pressable onPress={onDelete} className="mt-6 py-3 items-center" disabled={!isAdmin}>
          <Typography className="text-red-600">Delete Event</Typography>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      {eventData && (
        <View>
          <View style={{ flexDirection:'row', alignItems:'center', marginBottom:12 }}>
            <Typography variant="headingLg" style={{ flex:1 }}>{eventData.title}</Typography>
            {isAdmin && (
              <Pressable onPress={() => setEditing(true)} accessibilityLabel="Edit Event" style={{ paddingHorizontal:14, paddingVertical:10, borderRadius:14, backgroundColor: colors.primary }}>
                <Typography style={{ color:'#fff', fontWeight:'600' }}>Edit</Typography>
              </Pressable>
            )}
          </View>
          {eventData.starts_at && (
            <Typography variant="bodySmMuted" className="mb-2">{formatRelativeTime(eventData.starts_at)} • {new Date(eventData.starts_at).toLocaleString()}</Typography>
          )}
          {eventData.location && <Typography variant="bodySm" className="mb-2">📍 {eventData.location}</Typography>}
          {eventData.description && (
            <Card className="p-4 mb-4">
              <MarkdownRenderer content={eventData.description} />
            </Card>
          )}
          {isAdmin && (
            <Pressable onPress={onDelete} className="py-3 items-center" accessibilityLabel="Delete Event">
              <Typography className="text-red-600">Delete Event</Typography>
            </Pressable>
          )}
        </View>
      )}
    </ScrollView>
  );
}
