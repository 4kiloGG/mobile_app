import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import EnhancedAnnouncementCard from '@/components/cards/EnhancedAnnouncementCard';
import { LoadError } from '@/components/composite/LoadError';
import AnimatedFloatingButton from '@/components/primitives/AnimatedFloatingButton';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAnnouncements } from '@/hooks/useContentLists';
import type { AnnouncementSummary } from '@/services/announcements/announcements';

export default function AnnouncementsScreen() {
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const { user } = useAuth();
  const [query, setQuery] = useState('');

  const { items, loading, refreshing, loadingMore, error, hasMore, refresh, loadMore } = useAnnouncements();

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;

  const filtered = useMemo(() => {
    if (!isSearching) return items;
    return items.filter(item => {
      const titleMatch = item.title.toLowerCase().includes(normalizedQuery);
      const tagMatch = item.tags?.some(tag => tag.toLowerCase().includes(normalizedQuery)) ?? false;
      return titleMatch || tagMatch;
    });
  }, [items, isSearching, normalizedQuery]);

  const hero = !isSearching ? filtered[0] : undefined;
  const listData = isSearching ? filtered : filtered.slice(1);
  const horizontalPad = spacing?.[4] ?? 16;

  const openAnnouncement = (id: string) => {
    router.push({ pathname: '/announcements/[id]', params: { id } });
  };

  const renderItem = ({ item }: { item: AnnouncementSummary }) => (
    <EnhancedAnnouncementCard
      title={item.title}
      created_at={item.created_at}
      image_url={item.image_url || undefined}
      image_path={item.image_path || undefined}
      image_alt={item.image_alt || undefined}
      tags={item.tags || undefined}
      onPress={() => openAnnouncement(item.id)}
    />
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Announcements"
        subtitle="Fellowship news and official updates"
        icon="megaphone-outline"
        onBack={() => router.back()}
      />

      <View style={{ paddingHorizontal: horizontalPad, paddingTop: 12, paddingBottom: 8 }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search announcements…"
          accessibilityLabel="Search announcements"
        />
      </View>

      <FlatList
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        data={listData}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          hero ? (
            <View style={{ paddingTop: 8 }}>
              <View style={{ marginBottom: 20, paddingHorizontal: horizontalPad }}>
                <EnhancedAnnouncementCard
                  title={hero.title}
                  created_at={hero.created_at}
                  image_url={hero.image_url || undefined}
                  image_path={hero.image_path || undefined}
                  image_alt={hero.image_alt || undefined}
                  tags={hero.tags || undefined}
                  featured={true}
                  onPress={() => openAnnouncement(hero.id)}
                />
              </View>

              {listData.length > 0 && (
                <View style={{ paddingHorizontal: horizontalPad, marginBottom: 12 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.borderSubtle }} />
                    <Typography
                      variant="bodyXs"
                      style={{
                        color: colors.textMuted,
                        marginHorizontal: 14,
                        fontFamily: 'Inter_500Medium',
                      }}
                    >
                      More Announcements
                    </Typography>
                    <View style={{ flex: 1, height: 1, backgroundColor: colors.borderSubtle }} />
                  </View>
                </View>
              )}
            </View>
          ) : null
        }
        ListEmptyComponent={
          hero ? null : error && items.length === 0 ? null : loading && items.length === 0 ? (
            <View style={{ padding: horizontalPad }}>
              <ListSkeleton count={3} />
            </View>
          ) : isSearching ? (
            <View style={{ padding: horizontalPad }}>
              <EmptyState
                icon="search-outline"
                title="No matching announcements"
                description={`Nothing matched "${query.trim()}". Try another keyword.`}
                action={
                  <Button
                    title="Clear search"
                    variant="outline"
                    size="sm"
                    onPress={() => setQuery('')}
                  />
                }
              />
            </View>
          ) : (
            <View style={{ padding: horizontalPad }}>
              <EmptyState
                icon="megaphone-outline"
                title="No Announcements Yet"
                description="Stay tuned for important updates and news!"
              />
            </View>
          )
        }
        ListFooterComponent={
          <View style={{ paddingVertical: 20, paddingHorizontal: horizontalPad }}>
            {error && (
              <LoadError
                message={error.message}
                onRetry={items.length > 0 && hasMore ? loadMore : refresh}
              />
            )}

            {loadingMore && (
              <View style={{ alignItems: 'center', paddingVertical: 16 }}>
                <ActivityIndicator size="small" color={colors.primary} />
              </View>
            )}

            {!loadingMore && !error && hasMore && !isSearching && (
              <Button
                title="Load More Announcements"
                variant="outline"
                fullWidth
                onPress={loadMore}
              />
            )}
          </View>
        }
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      />

      {user?.role === 'admin' && (
        <AnimatedFloatingButton
          onPress={() => router.push('/announcements/create')}
          icon="add"
          colors={colors}
        />
      )}
    </View>
  );
}
