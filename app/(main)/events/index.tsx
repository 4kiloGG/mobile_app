import React, { useCallback, useEffect, useState, useRef } from 'react';
import { ScrollView, RefreshControl, Pressable, View, ActivityIndicator, Animated } from 'react-native';
import AnimatedFloatingButton from '@/components/primitives/AnimatedFloatingButton';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import EnhancedEventCard from '@/components/cards/EnhancedEventCard';
import { listUpcomingEvents, EventSummary } from '@/services/events/events';
import { eventsEvents } from '@/services/events/eventsLive';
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
    <ScrollView 
      style={{ flex: 1, backgroundColor: colors.bg }} 
      contentContainerStyle={{ paddingBottom: 100 }}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
    >
      {/* Header */}
      <LinearGradient
        colors={[colors.primary + '20', colors.primary + '05']}
        style={{
          paddingHorizontal: 20,
          paddingVertical: 24,
          marginBottom: 24,
        }}
      >
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <View style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: colors.primary,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 16,
            }}>
              <Typography style={{ fontSize: 20 }}>📅</Typography>
            </View>
            <View style={{ flex: 1 }}>
              <Typography
                variant="headingLg"
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                  fontSize: 28,
                }}
              >
                Events
              </Typography>
              <Typography
                variant="bodyXs"
                style={{
                  color: colors.textMuted,
                  fontFamily: 'Inter_500Medium',
                  marginTop: 2,
                }}
              >
                Discover upcoming activities
              </Typography>
            </View>
          </View>
          

        </View>
      </LinearGradient>

      {/* Loading State */}
      {loading && events.length === 0 && (
        <View>
          {[0, 1, 2, 3].map(i => (
            <EnhancedEventCard
              key={i}
              title=""
              starts_at=""
              onPress={() => {}}
              loading={true}
            />
          ))}
        </View>
      )}

      {/* Empty State */}
      {events.length === 0 && !loading && (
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
            style={{
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            No Upcoming Events
          </Typography>
          <Typography
            variant="bodySmMuted"
            style={{
              color: colors.textMuted,
              textAlign: 'center',
              lineHeight: 20,
            }}
          >
            Check back later for exciting events and activities!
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
          onPress={() => router.push({ pathname: '/(main)/events/[id]', params: { id: event.id } } as any)}
        />
      ))}

      {/* Load More */}
      {nextCursor && !loading && (
        <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
          <Pressable
            onPress={loadMore}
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
            {loadingMore ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <>
                <Typography
                  style={{
                    color: colors.primary,
                    fontFamily: 'Inter_600SemiBold',
                    marginRight: 8,
                  }}
                >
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
