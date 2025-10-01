import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, Pressable, Animated } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { useToast } from '@/components/primitives/Toast';
import EventEditor from '@/components/composite/EventEditor';
import { updateEvent } from '@/services/events/eventsAdmin';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';

const gradientColors = [
  ['#667eea', '#764ba2'] as const,
  ['#11998e', '#38ef7d'] as const,
  ['#fdc830', '#f37335'] as const,
  ['#a8edea', '#fed6e3'] as const,
];

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  
  // Random gradient for visual variety
  const eventGradient = gradientColors[Math.floor(Math.random() * gradientColors.length)];

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!id || !token) return;
    
    const loadEvent = async () => {
      try {
        setLoading(true);
        // For now, we'll need to fetch all events and find the one we need
        // This could be optimized with a dedicated getEvent endpoint
        const response = await listUpcomingEvents({ days: 90, limit: 10 });
        const eventData = response.items.find(e => e.id === id);
        if (!eventData) {
          throw new Error('Event not found');
        }
        setEvent(eventData);
        setError(null);
      } catch (err) {
        setError('Failed to load event');
        console.error('Error loading event:', err);
      } finally {
        setLoading(false);
      }
    };

    loadEvent();
  }, [id, token]);

  useEffect(() => {
    // Animate content in
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  const handleBack = () => {
    try {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace(`/events/${id}`);
      }
    } catch {
      router.replace('/events');
    }
  };

  if (status === 'initializing' || loading) return null;
  if (!isAuthenticated || !isAdmin) return null;
  if (error || !event) {
    return (
      <View style={{ 
        flex: 1, 
        backgroundColor: colors.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
        <Typography variant="headingSm" style={{ color: colors.charcoal, marginBottom: 8 }}>
          {error || 'Event not found'}
        </Typography>
        <Pressable onPress={handleBack}>
          <Typography style={{ color: colors.primary }}>Go back</Typography>
        </Pressable>
      </View>
    );
  }

  async function onSubmit(data: any) {
    if (!token || !id) throw new Error('Not authenticated');
    try {
      await updateEvent(id, data, token);
      show('Event updated successfully!', 'success');
      router.replace(`/events/${id}` as any);
    } catch (error) {
      show('Failed to update event', 'error');
    }
  }

  const eventDate = new Date(event.starts_at);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <LinearGradient
        colors={eventGradient}
        style={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 24,
        }}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 20,
        }}>
          <Pressable
            onPress={handleBack}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}
          >
            <Ionicons name="chevron-back" size={24} color="white" />
          </Pressable>
          
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingLg"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 28,
              }}
            >
              Edit Event
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                marginTop: 4,
              }}
            >
              Update event details and information
            </Typography>
          </View>
        </View>

        {/* Calendar Icon and Date */}
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.9)',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 20,
            shadowColor: 'rgba(0,0,0,0.2)',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 1,
            shadowRadius: 8,
            elevation: 8,
          }}>
            <Typography
              style={{
                color: eventGradient[0],
                fontSize: 24,
                fontFamily: 'Inter_700Bold',
                marginBottom: 2,
              }}
            >
              {eventDate.getDate().toString().padStart(2, '0')}
            </Typography>
            <Typography
              style={{
                color: eventGradient[0],
                fontSize: 12,
                fontFamily: 'Inter_600SemiBold',
                textTransform: 'uppercase',
              }}
            >
              {eventDate.toLocaleString('default', { month: 'short' })}
            </Typography>
          </View>

          <View style={{ flex: 1 }}>
            <Typography
              variant="headingSm"
              style={{
                color: 'white',
                fontFamily: 'Inter_700Bold',
                fontSize: 20,
                marginBottom: 8,
                textShadowColor: 'rgba(0,0,0,0.3)',
                textShadowOffset: { width: 0, height: 1 },
                textShadowRadius: 3,
              }}
              numberOfLines={2}
            >
              {event.title}
            </Typography>
            
            <Typography
              variant="bodySm"
              style={{
                color: 'rgba(255,255,255,0.9)',
                fontFamily: 'Inter_500Medium',
                lineHeight: 20,
              }}
            >
              Modify event details and keep your community informed.
            </Typography>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Form Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            padding: 20,
          }}
        >
          <View style={{
            backgroundColor: colors.surfaceElevated,
            borderRadius: 20,
            padding: 24,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.1,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 20,
            }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: eventGradient[0] + '20',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: 12,
              }}>
                <Ionicons name="create-outline" size={20} color={eventGradient[0]} />
              </View>
              <Typography
                variant="headingSm"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Update Event Details
              </Typography>
            </View>
            
            <EventEditor 
              initial={{
                title: event.title,
                description: event.description,
                starts_at: event.starts_at,
                ends_at: event.ends_at,
                location: event.location,
                image_path: event.image_path,
                image_alt: event.image_alt,
              }}
              onSubmit={onSubmit} 
              submitLabel="Update Event"
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}