import React, { useEffect } from 'react';
import { ScrollView } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import EventEditor from '@/components/composite/EventEditor';
import { createEvent } from '@/services/events/eventsAdmin';
import { useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useToast } from '@/components/primitives/Toast';

export default function CreateEventScreen() {
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();

  const { show } = useToast();

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  if (status === 'initializing') return null; // splash handled elsewhere
  if (!isAuthenticated || !isAdmin) return null;

  async function onSubmit(data: any) {
    if (!token) throw new Error('Not authenticated');
    const created = await createEvent(data, token);
    show('Event created', 'success');
    router.replace(`/events/${created.id}` as any);
  }

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-4">Create Event</Typography>
      <EventEditor onSubmit={onSubmit} submitLabel="Create" />
    </ScrollView>
  );
}
