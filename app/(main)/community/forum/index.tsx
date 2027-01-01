import React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { LoadError } from '@/components/composite/LoadError';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useForumPosts } from '@/hooks/useContentLists';

export default function ForumListScreen() {
  const { colors, spacing } = useThemeTokens();
  const { isAuthenticated, isGraduated } = useAuth();
  const router = useRouter();
  const { items, loading, error, isEmpty, hasMore, refreshing, loadingMore, refresh, loadMore } = useForumPosts();
  const horizontalPad = spacing?.[4] ?? 16;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Forum"
        subtitle="Community discussions"
        icon="chatbubbles-outline"
        onBack={() => router.back()}
        rightActions={
          isAuthenticated && !isGraduated ? (
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel="Create forum post"
              hitSlop={8}
              onPress={() => router.push('/(main)/community/forum/create')}
              style={({ pressed }) => ({
                minHeight: 36,
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 18,
                backgroundColor: pressed ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <Typography variant="bodyXs" style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' }}>
                New
              </Typography>
            </Pressable>
          ) : undefined
        }
      />

      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ padding: horizontalPad, paddingBottom: 72 }}
        renderItem={({ item }) => (
          <ForumPostCard
            post={item}
            onPress={() =>
              router.push({ pathname: '/(main)/community/forum/[id]', params: { id: item.id } })
            }
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        onEndReachedThreshold={0.6}
        onEndReached={loadMore}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListEmptyComponent={
          loading && items.length === 0 ? (
            <ListSkeleton count={3} />
          ) : error ? (
            <LoadError message={error.message} onRetry={refresh} />
          ) : isEmpty ? (
            <EmptyState
              icon="chatbubbles-outline"
              title="No discussions yet"
              description="Start a conversation with the fellowship community."
            />
          ) : null
        }
        ListFooterComponent={
          error && items.length > 0 ? (
            <LoadError message={error.message} onRetry={hasMore ? loadMore : refresh} />
          ) : loadingMore ? (
            <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
          ) : null
        }
      />
    </View>
  );
}
