import React, { useState } from 'react';
import { ScrollView, RefreshControl, Pressable, View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import AnimatedFloatingButton from '@/components/primitives/AnimatedFloatingButton';
import { Typography } from '@/components/primitives/Typography';
import EnhancedEventCard from '@/components/cards/EnhancedEventCard';
import EventsHeader from '@/components/composite/events/EventsHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEventsList } from '@/hooks/useEventsList';
import type { EventWhen } from '@/schemas/events';
import { errorMessage } from '@/utils/error-message';

export default function EventsScreen() {
  const [when, setWhen] = useState<EventWhen>('upcoming');
  const { user } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const isAdmin = user?.role === 'admin';
  const list = useEventsList(when);
  const events = list.items;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => void list.refresh()} />}
    >
      <EventsHeader when={when} onChange={setWhen} />

      {/* Loading State */}
      {list.loading && events.length === 0 && (
        <View>
          {[0, 1, 2, 3].map(i => (
            <EnhancedEventCard key={i} title="" starts_at="" onPress={() => {}} loading={true} />
          ))}
        </View>
      )}

      {/* Error State */}
      {list.error && events.length === 0 && !list.loading && (
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          margin: 20,
          padding: 24,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.danger,
        }}>
          <Typography variant="bodySm" style={{ color: colors.danger, textAlign: 'center', marginBottom: 12 }}>
            {errorMessage(list.error, 'Failed to load events.')}
          </Typography>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Try loading events again"
            onPress={() => void list.refresh()}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 12, backgroundColor: colors.primary, minHeight: 44, justifyContent: 'center' }}
          >
            <Typography style={{ color: colors.surface, fontFamily: 'Inter_600SemiBold' }}>Try again</Typography>
          </Pressable>
        </View>
      )}

      {/* Empty State */}
      {list.isEmpty && (
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          margin: 20,
          padding: 32,
          alignItems: 'center',
          borderWidth: 2,
          borderColor: colors.primary + '40',
          borderStyle: 'dashed',
        }}>
          <View style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 16,
          }}>
            <Typography style={{ fontSize: 32 }}>📅</Typography>
          </View>
          <Typography
            variant="headingSm"
            style={{ color: colors.charcoal, textAlign: 'center', marginBottom: 8, fontFamily: 'Inter_600SemiBold' }}
          >
            {when === 'upcoming' ? 'No Upcoming Events' : 'No Past Events'}
          </Typography>
          <Typography variant="bodySmMuted" style={{ color: colors.textMuted, textAlign: 'center', lineHeight: 20 }}>
            {when === 'upcoming'
              ? 'Check back later for exciting events and activities!'
              : 'Events that have happened will appear here.'}
          </Typography>
        </View>
      )}

      {/* Events List */}
      {events.map(event => (
        <EnhancedEventCard
          key={event.id}
          title={event.title}
          starts_at={event.starts_at}
          location={event.location || undefined}
          description={event.description || undefined}
          attended={Boolean(event.attended)}
          onPress={() => router.push({ pathname: '/(main)/events/[id]', params: { id: event.id } } as any)}
        />
      ))}

      {/* Load More */}
      {list.hasMore && (
        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Load more events"
            onPress={() => void list.loadMore()}
            disabled={list.loadingMore}
            style={{
              backgroundColor: colors.surfaceElevated,
              borderRadius: 12,
              padding: 16,
              alignItems: 'center',
              borderWidth: 1,
              borderColor: colors.primary + '40',
              flexDirection: 'row',
              justifyContent: 'center',
            }}
          >
            {list.loadingMore ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Typography style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold', marginRight: 8 }}>
                  Load More Events
                </Typography>
                <Ionicons name="chevron-down" size={16} color={colors.primary} />
              </>
            )}
          </Pressable>
        </View>
      )}

      {/* Animated Floating Action Button for Admin */}
      {isAdmin && (
        <AnimatedFloatingButton
          onPress={() => router.push({ pathname: '/(main)/events/create' } as any)}
          icon="add"
          colors={colors}
        />
      )}
    </ScrollView>
  );
}
