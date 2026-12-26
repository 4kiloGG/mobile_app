import React, { useState } from 'react';
import { ActivityIndicator, View, FlatList } from 'react-native';
import { TabNavigation } from '@/components/primitives/TabNavigation';
import { EmptyState } from '@/components/primitives/EmptyState';
import { FloatingActionButton } from '@/components/primitives/FloatingActionButton';
import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { Button } from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import { LoadError } from '@/components/composite/LoadError';
import { useBlogPosts, useForumPosts } from '@/hooks/useContentLists';

type TabType = 'blog' | 'forum';

export default function CommunityScreen() {
  const { colors } = useThemeTokens();
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<TabType>('blog');
  const blog = useBlogPosts();
  const forum = useForumPosts();

  const handleCreateBlogPost = () => {
    router.push('/community/blog/create');
  };

  const handleCreateForumPost = () => {
    router.push('/community/forum/create');
  };

  const tabs = [
    { id: 'blog', label: 'Blog', icon: 'library' as const },
    { id: 'forum', label: 'Forum', icon: 'chatbubbles' as const },
  ];

  const renderBlogContent = () => {
    if (blog.error && blog.items.length === 0) {
      return <LoadError message={blog.error.message} onRetry={blog.refresh} />;
    }
    if (blog.isEmpty) {
      return (
        <EmptyState
          icon="library-outline"
          title="No Blog Posts Yet"
          description="Be the first to share your thoughts and insights with the community."
          action={
            isAuthenticated && (
              <Button
                title="Write First Post"
                variant="solid"
                size="md"
                onPress={handleCreateBlogPost}
              />
            )
          }
        />
      );
    }

    return (
      <FlatList
        data={blog.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BlogPostCard
            post={item}
            onPress={() => router.push(`/community/blog/${item.slug}`)}
          />
        )}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        showsVerticalScrollIndicator={false}
        refreshing={blog.refreshing}
        onRefresh={blog.refresh}
        onEndReachedThreshold={0.6}
        onEndReached={blog.loadMore}
        ListFooterComponent={
          blog.error ? <LoadError message={blog.error.message} onRetry={blog.hasMore ? blog.loadMore : blog.refresh} />
            : blog.loadingMore ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
            : null
        }
      />
    );
  };

  const renderForumContent = () => {
    if (forum.error && forum.items.length === 0) {
      return <LoadError message={forum.error.message} onRetry={forum.refresh} />;
    }
    if (forum.isEmpty) {
      return (
        <EmptyState
          icon="chatbubbles-outline"
          title="No Discussions Yet"
          description="Start a conversation, ask questions, or share your experiences with the community."
          action={
            isAuthenticated && (
              <Button
                title="Start Discussion"
                variant="solid"
                size="md"
                onPress={handleCreateForumPost}
              />
            )
          }
        />
      );
    }

    return (
      <FlatList
        data={forum.items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ForumPostCard
            post={item}
            onPress={() => router.push(`/community/forum/${item.id}`)}
          />
        )}
        contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        showsVerticalScrollIndicator={false}
        refreshing={forum.refreshing}
        onRefresh={forum.refresh}
        onEndReachedThreshold={0.6}
        onEndReached={forum.loadMore}
        ListFooterComponent={
          forum.error ? <LoadError message={forum.error.message} onRetry={forum.hasMore ? forum.loadMore : forum.refresh} />
            : forum.loadingMore ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
            : null
        }
      />
    );
  };

  return (
    <>
      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(tabId) => setActiveTab(tabId as TabType)}
      />

      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {activeTab === 'blog' ? renderBlogContent() : renderForumContent()}
      </View>

      {isAuthenticated && (
        <FloatingActionButton
          icon="add"
          onPress={activeTab === 'blog' ? handleCreateBlogPost : handleCreateForumPost}
          position={{ right: 20, bottom: 100 }}
        />
      )}
    </>
  );
}