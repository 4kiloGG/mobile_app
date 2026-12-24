import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import EventEditor from '@/components/composite/EventEditor';
import { updateEvent } from '@/services/events/eventsAdmin';
import {  EventSummary, getEvent } from '@/services/events/events';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!id || !token) return;
    
    const loadEvent = async () => {
      try {
        const foundEvent = await getEvent(id);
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
      show('Event updated successfully!', 'success');
      router.back();
    } catch (error) {
      console.error('Failed to update event:', error);
      show('Failed to update event. Please try again.', 'error');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleDelete = () => {
    // TODO: Implement delete functionality
    show('Delete functionality coming soon', 'info');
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