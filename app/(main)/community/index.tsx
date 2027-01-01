import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useRouter } from 'expo-router';

import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { FloatingActionButton } from '@/components/primitives/FloatingActionButton';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { TabNavigation } from '@/components/primitives/TabNavigation';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useBlogPosts, useForumPosts } from '@/hooks/useContentLists';

type TabType = 'blog' | 'forum';

export default function CommunityScreen() {
  const { colors, spacing } = useThemeTokens();
  const { isAuthenticated, isAdmin } = useAuth();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabType>('blog');
  const [query, setQuery] = useState('');
  const blog = useBlogPosts();
  const forum = useForumPosts();

  const normalizedQuery = query.trim().toLowerCase();
  const isSearching = normalizedQuery.length > 0;
  const horizontalPad = spacing?.[4] ?? 16;

  const filteredBlog = useMemo(() => {
    if (!isSearching) return blog.items;
    return blog.items.filter(post => {
      const titleMatch = post.title.toLowerCase().includes(normalizedQuery);
      const summaryMatch = post.summary?.toLowerCase().includes(normalizedQuery) ?? false;
      const tagMatch = post.tags?.some(tag => tag.toLowerCase().includes(normalizedQuery)) ?? false;
      return titleMatch || summaryMatch || tagMatch;
    });
  }, [blog.items, isSearching, normalizedQuery]);

  const filteredForum = useMemo(() => {
    if (!isSearching) return forum.items;
    return forum.items.filter(post => {
      const titleMatch = post.title.toLowerCase().includes(normalizedQuery);
      const bodyMatch = post.body_markdown.toLowerCase().includes(normalizedQuery);
      const tagMatch = post.tags?.some(tag => tag.toLowerCase().includes(normalizedQuery)) ?? false;
      return titleMatch || bodyMatch || tagMatch;
    });
  }, [forum.items, isSearching, normalizedQuery]);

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

  const renderSearchEmpty = () => (
    <View style={{ padding: horizontalPad }}>
      <EmptyState
        icon="search-outline"
        title="No matching posts"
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
  );

  const renderBlogContent = () => {
    if (blog.loading && blog.items.length === 0) {
      return (
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      );
    }
    if (blog.error && blog.items.length === 0) {
      return <LoadError message={blog.error.message} onRetry={blog.refresh} />;
    }
    if (isSearching && filteredBlog.length === 0) {
      return renderSearchEmpty();
    }
    if (blog.isEmpty) {
      return (
        <EmptyState
          icon="library-outline"
          title="No Blog Posts Yet"
          description="Be the first to share your thoughts and insights with the community."
          action={
            isAdmin && (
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
        keyboardShouldPersistTaps="handled"
        data={filteredBlog}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <BlogPostCard
            post={item}
            onPress={() => router.push(`/community/blog/${item.slug}`)}
          />
        )}
        contentContainerStyle={{ padding: horizontalPad, paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        showsVerticalScrollIndicator={false}
        refreshing={blog.refreshing}
        onRefresh={blog.refresh}
        onEndReachedThreshold={0.6}
        onEndReached={isSearching ? undefined : blog.loadMore}
        ListFooterComponent={
          blog.error ? <LoadError message={blog.error.message} onRetry={blog.hasMore ? blog.loadMore : blog.refresh} />
            : blog.loadingMore ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
            : null
        }
      />
    );
  };

  const renderForumContent = () => {
    if (forum.loading && forum.items.length === 0) {
      return (
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      );
    }
    if (forum.error && forum.items.length === 0) {
      return <LoadError message={forum.error.message} onRetry={forum.refresh} />;
    }
    if (isSearching && filteredForum.length === 0) {
      return renderSearchEmpty();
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
        keyboardShouldPersistTaps="handled"
        data={filteredForum}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ForumPostCard
            post={item}
            onPress={() => router.push(`/community/forum/${item.id}`)}
          />
        )}
        contentContainerStyle={{ padding: horizontalPad, paddingBottom: 120 }}
        ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
        showsVerticalScrollIndicator={false}
        refreshing={forum.refreshing}
        onRefresh={forum.refresh}
        onEndReachedThreshold={0.6}
        onEndReached={isSearching ? undefined : forum.loadMore}
        ListFooterComponent={
          forum.error ? <LoadError message={forum.error.message} onRetry={forum.hasMore ? forum.loadMore : forum.refresh} />
            : forum.loadingMore ? <ActivityIndicator style={{ marginTop: 16 }} color={colors.primary} />
            : null
        }
      />
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Community"
        subtitle="Articles, discussions & fellowship Q&A"
        icon="chatbubbles-outline"
      />

      <TabNavigation
        tabs={tabs}
        activeTab={activeTab}
        onTabChange={(tabId) => setActiveTab(tabId as TabType)}
      />

      <View style={{ paddingHorizontal: horizontalPad, paddingTop: 12, paddingBottom: 4 }}>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={activeTab === 'blog' ? 'Search blog posts…' : 'Search discussions…'}
          accessibilityLabel="Search community posts"
        />
      </View>

      <View style={{ flex: 1 }}>
        {activeTab === 'blog' ? renderBlogContent() : renderForumContent()}
      </View>

      {(activeTab === 'blog' ? isAdmin : isAuthenticated) && (
        <FloatingActionButton
          icon="add"
          accessibilityLabel={activeTab === 'blog' ? 'Write blog post' : 'Start forum discussion'}
          onPress={activeTab === 'blog' ? handleCreateBlogPost : handleCreateForumPost}
          position={{ right: 20, bottom: 20 }}
        />
      )}
    </View>
  );
}
