import React from 'react';
import { ActivityIndicator, View, FlatList, RefreshControl } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { LoadError } from '@/components/composite/LoadError';
import { useForumPosts } from '@/hooks/useContentLists';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { Typography } from '@/components/primitives/Typography';
import { TouchableOpacity } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';

export default function ForumListScreen() {
  const { colors } = useThemeTokens();
  const { isAuthenticated, isGraduated } = useAuth();
  const router = useRouter();
  const { items, error, isEmpty, hasMore, refreshing, loadingMore, refresh, loadMore } = useForumPosts();

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, paddingTop: 56 }}>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 72 }}
  renderItem={({ item }) => <ForumPostCard post={item} onPress={()=> router.push({ pathname: '/(main)/community/forum/[id]', params: { id: item.id } })} />}
        ItemSeparatorComponent={()=> <View style={{ height: 12 }} />}
        onEndReachedThreshold={0.6}
        onEndReached={loadMore}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        ListHeaderComponent={
          <View className="px-1 mb-4 flex-row items-center justify-between">
            <Typography variant="headingLg">Forum</Typography>
            {isAuthenticated && !isGraduated && (
              <TouchableOpacity onPress={()=> router.push('/(main)/community/forum/create')} className="px-3 py-1 rounded-md bg-primary">
                <Typography className="text-white" variant="bodySm">New</Typography>
              </TouchableOpacity>
            )}
          </View>
        }
        ListEmptyComponent={
          error ? <LoadError message={error.message} onRetry={refresh} />
            : isEmpty ? <Typography className="px-1 mt-10 text-center text-muted-foreground">No discussions yet.</Typography>
            : null
        }
        ListFooterComponent={
          error && items.length > 0 ? <LoadError message={error.message} onRetry={hasMore ? loadMore : refresh} />
            : loadingMore ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
            : null
        }
      />
    </View>
  );
}
