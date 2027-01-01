import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import EnhancedEventCard from '@/components/cards/EnhancedEventCard';
import EventsHeader from '@/components/composite/events/EventsHeader';
import { LoadError } from '@/components/composite/LoadError';
import AnimatedFloatingButton from '@/components/primitives/AnimatedFloatingButton';
import Button from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useEventsList } from '@/hooks/useEventsList';
import type { EventWhen } from '@/schemas/events';
import type { EventSummary } from '@/services/events/events';
import { runDueEventReminders } from '@/services/events/eventsAdmin';
import { errorMessage } from '@/utils/error-message';

export default function EventsScreen() {
  const [when, setWhen] = useState<EventWhen>('upcoming');
  const [searchQuery, setSearchQuery] = useState('');
  const [runningReminders, setRunningReminders] = useState(false);
  const { user, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const isAdmin = user?.role === 'admin';
  const list = useEventsList(when);
  const events = list.items;

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return events;
    return events.filter(ev => {
      const hay = `${ev.title || ''} ${ev.location || ''} ${ev.description || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [events, searchQuery]);

  const handleRunReminders = useCallback(async () => {
    if (!token || runningReminders) return;
    setRunningReminders(true);
    try {
      const res = await runDueEventReminders(token);
      Alert.alert('Event Reminders', `Sent ${res.sent_count} reminder(s).`);
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to run due event reminders.'));
    } finally {
      setRunningReminders(false);
    }
  }, [token, runningReminders]);

  const handleOpenEvent = useCallback(
    (id: string) => {
      router.push({ pathname: '/(main)/events/[id]', params: { id } } as any);
    },
    [router],
  );

  const renderItem = useCallback(
    ({ item }: { item: EventSummary }) => (
      <EnhancedEventCard
        title={item.title}
        starts_at={item.starts_at}
        ends_at={item.ends_at}
        location={item.location || undefined}
        description={item.description || undefined}
        attended={Boolean(item.attended)}
        onPress={() => handleOpenEvent(item.id)}
      />
    ),
    [handleOpenEvent],
  );

  const header = useMemo(
    () => (
      <View>
        <EventsHeader
          when={when}
          onChange={setWhen}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />
        {isAdmin ? (
          <View style={{ paddingHorizontal: 20, marginBottom: 8, alignItems: 'flex-end' }}>
            <Button
              title={runningReminders ? 'Sending Reminders…' : 'Send Due Reminders'}
              variant="outline"
              size="sm"
              loading={runningReminders}
              disabled={runningReminders}
              onPress={() => void handleRunReminders()}
            />
          </View>
        ) : null}
      </View>
    ),
    [when, searchQuery, isAdmin, runningReminders, handleRunReminders],
  );

  const isFiltered = searchQuery.trim().length > 0;

  const emptyComponent = useMemo(() => {
    if (list.loading && events.length === 0) {
      return (
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <ListSkeleton count={4} />
        </View>
      );
    }
    if (list.error && events.length === 0) {
      return (
        <LoadError
          message={errorMessage(list.error, 'Failed to load events.')}
          onRetry={() => void list.refresh()}
        />
      );
    }
    if (isFiltered && filteredEvents.length === 0 && events.length > 0) {
      return (
        <EmptyState
          compact
          icon="search-outline"
          title="No Matching Events"
          description={`No ${when} events match “${searchQuery.trim()}”.`}
          action={
            <Button
              title="Clear search"
              variant="outline"
              onPress={() => setSearchQuery('')}
            />
          }
        />
      );
    }
    if (list.isEmpty) {
      return (
        <EmptyState
          compact
          icon="calendar-outline"
          title={when === 'upcoming' ? 'No Upcoming Events' : 'No Past Events'}
          description={
            when === 'upcoming'
              ? 'Check back later for upcoming fellowship events and activities.'
              : 'Events that have taken place will appear here.'
          }
        />
      );
    }
    return null;
  }, [list.loading, list.error, list.isEmpty, list.refresh, events.length, isFiltered, filteredEvents.length, when, searchQuery]);

  const footerComponent = useMemo(() => {
    if (list.loadingMore) {
      return (
        <View style={{ paddingVertical: 16, alignItems: 'center' }}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      );
    }
    if (list.hasMore && !isFiltered) {
      return (
        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          <Button
            title="Load More Events"
            variant="outline"
            fullWidth
            onPress={() => void list.loadMore()}
          />
        </View>
      );
    }
    return null;
  }, [list.loadingMore, list.hasMore, list.loadMore, isFiltered, colors.primary]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={filteredEvents}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={emptyComponent}
        ListFooterComponent={footerComponent}
        contentContainerStyle={{ paddingBottom: 112, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={list.refreshing}
            onRefresh={() => void list.refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        onEndReached={() => {
          if (list.hasMore && !list.loadingMore && !isFiltered) {
            void list.loadMore();
          }
        }}
        onEndReachedThreshold={0.4}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      {isAdmin ? (
        <AnimatedFloatingButton
          onPress={() => router.push({ pathname: '/(main)/events/create' } as any)}
          icon="add"
          colors={colors}
        />
      ) : null}
    </View>
  );
}
