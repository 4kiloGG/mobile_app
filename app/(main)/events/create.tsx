import React, { useEffect, useRef } from 'react';
import { ScrollView, View, Pressable, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import EventEditor from '@/components/composite/EventEditor';
import { createEvent } from '@/services/events/eventsAdmin';
import { invalidateEventsInClient } from '@/services/cache/invalidate-events';
import { useRouter } from 'expo-router';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useToast } from '@/components/primitives/Toast';

const gradientColors = [
  ['#667eea', '#764ba2'] as const,
  ['#11998e', '#38ef7d'] as const,
  ['#fdc830', '#f37335'] as const,
  ['#a8edea', '#fed6e3'] as const,
];

export default function CreateEventScreen() {
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const { show } = useToast();
  const queryClient = useQueryClient();
  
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
        router.replace('/events');
      }
    } catch {
      router.replace('/events');
    }
  };

  if (status === 'initializing') return null;
  if (!isAuthenticated || !isAdmin) return null;

  async function onSubmit(data: any) {
    if (!token) throw new Error('Not authenticated');
    try {
      const created = await createEvent(data, token);
      invalidateEventsInClient(queryClient);
      show('Event created successfully!', 'success');
      router.replace(`/events/${created.id}` as any);
    } catch (error) {
      show('Failed to create event', 'error');
    }
  }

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
            accessibilityRole="button"
            accessibilityLabel="Go back"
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
              Create Event
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                marginTop: 4,
              }}
            >
              Plan and organize community activities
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
              {new Date().getDate().toString().padStart(2, '0')}
            </Typography>
            <Typography
              style={{
                color: eventGradient[0],
                fontSize: 12,
                fontFamily: 'Inter_600SemiBold',
                textTransform: 'uppercase',
              }}
            >
              {new Date().toLocaleString('default', { month: 'short' })}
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
            >
              New Community Event
            </Typography>
            
            <Typography
              variant="bodySm"
              style={{
                color: 'rgba(255,255,255,0.9)',
                fontFamily: 'Inter_500Medium',
                lineHeight: 20,
              }}
            >
              Bring people together and create memorable experiences for your community.
            </Typography>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Form Content */}
      <ScrollView
        keyboardShouldPersistTaps="handled"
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
                <Ionicons name="calendar-outline" size={20} color={eventGradient[0]} />
              </View>
              <Typography
                variant="headingSm"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                }}
              >
                Event Details
              </Typography>
            </View>
            
            <EventEditor 
              onSubmit={onSubmit} 
              submitLabel="Create Event"
            />
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}
