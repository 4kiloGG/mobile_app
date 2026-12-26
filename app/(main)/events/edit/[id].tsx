import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import EventEditor from '@/components/composite/EventEditor';
import { updateEvent, deleteEvent } from '@/services/events/eventsAdmin';
import { EventSummary, getEvent } from '@/services/events/events';
import { invalidateEventsInClient } from '@/services/cache/invalidate-attendance';
import { errorMessage } from '@/utils/error-message';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const queryClient = useQueryClient();
  
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!id || !token) return;
    
    const loadEvent = async () => {
      try {
        const foundEvent = await getEvent(id, token ?? undefined);
        if (foundEvent) {
          setEvent(foundEvent);
        } else {
          setError('Event not found');
        }
      } catch (err) {
        console.error('Failed to load event:', err);
        setError('Failed to load event');
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id, token]);

  const handleUpdateEvent = async (eventData: any) => {
    if (!event || !token) return;

    try {
      await updateEvent(event.id, eventData, token);
      invalidateEventsInClient(queryClient);
      show('Event updated successfully!', 'success');
      router.back();
    } catch (error) {
      console.error('Failed to update event:', error);
      show(errorMessage(error, 'Failed to update event. Please try again.'), 'error');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleDelete = () => {
    if (!event || !token || deleting) return;
    Alert.alert(
      'Delete Event',
      'Are you sure you want to delete this event? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setDeleting(true);
            try {
              await deleteEvent(event.id, token);
              invalidateEventsInClient(queryClient);
              show('Event deleted', 'success');
              router.replace({ pathname: '/(main)/events' } as any);
            } catch (e) {
              show(errorMessage(e, 'Failed to delete event. Please try again.'), 'error');
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Loading..."
          subtitle="Please wait while we load the event"
          icon="calendar"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Error"
          subtitle={error || "Event not found"}
          icon="alert-circle"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Edit Event"
        subtitle={`Editing: ${event.title}`}
        icon="calendar"
        onBack={handleBack}
        rightActions={
          <Pressable
            onPress={handleDelete}
            disabled={deleting}
            accessibilityRole="button"
            accessibilityLabel="Delete event"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 12,
            }}
          >
            <Ionicons name="trash" size={20} color="white" />
          </Pressable>
        }
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          padding: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 20,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          <EventEditor
            initial={{
              title: event.title,
              description: event.description,
              event_type_id: event.event_type_id,
              starts_at: event.starts_at,
              ends_at: event.ends_at,
              qr_opens_at: event.qr_opens_at,
              qr_closes_at: event.qr_closes_at,
              location: event.location,
              reminder_offsets_minutes: event.reminder_offsets_minutes,
              image_path: event.image_path,
              image_alt: event.image_alt,
            }}
            onSubmit={handleUpdateEvent}
            submitLabel="Update Event"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}