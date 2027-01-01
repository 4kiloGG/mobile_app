import React from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';
import { LoadError } from '@/components/composite/LoadError';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useBlogPosts } from '@/hooks/useContentLists';

export default function BlogListScreen() {
  const { colors, spacing } = useThemeTokens();
  const { isAdmin } = useAuth();
  const { items, loading, error, isEmpty, hasMore, refreshing, loadingMore, refresh, loadMore } = useBlogPosts();
  const router = useRouter();
  const horizontalPad = spacing?.[4] ?? 16;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Blog"
        subtitle="Fellowship articles"
        icon="library-outline"
        onBack={() => router.back()}
        rightActions={
          isAdmin ? (
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel="Create blog post"
              hitSlop={8}
              onPress={() => router.push('/(main)/community/blog/create')}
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
          <BlogPostCard
            post={item}
            onPress={(p) =>
              router.push({ pathname: '/(main)/community/blog/[slug]', params: { slug: p.slug } })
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
              icon="library-outline"
              title="No posts yet"
              description="Published fellowship articles will appear here."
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
