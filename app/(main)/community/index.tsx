import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, ScrollView, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { TabNavigation } from '@/components/primitives/TabNavigation';
import { EmptyState } from '@/components/primitives/EmptyState';
import { FloatingActionButton } from '@/components/primitives/FloatingActionButton';
import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { Button } from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'expo-router';
import { BlogPost } from '@/schemas/blog/post';
import { ForumPost } from '@/schemas/forum/post';
import { fetchBlogPosts } from '@/services/blog';
import { fetchForumPosts } from '@/services/forum';
import { listen, AppEvents } from '@/utils/appEvents';

type TabType = 'blog' | 'forum';

export default function CommunityScreen() {
  const { colors } = useThemeTokens();
  const { isAdmin, isAuthenticated, token } = useAuth();
  const router = useRouter();
  
  const [activeTab, setActiveTab] = useState<TabType>('blog');
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);
  const [forumPosts, setForumPosts] = useState<ForumPost[]>([]);
  const [blogLoading, setBlogLoading] = useState(false);
  const [forumLoading, setForumLoading] = useState(false);
  const [blogRefreshing, setBlogRefreshing] = useState(false);
  const [forumRefreshing, setForumRefreshing] = useState(false);

  // Loading functions
  const loadBlogPosts = useCallback(async (reset = false) => {
    if (blogLoading) return;
    setBlogLoading(true);
    try {
      const res = await fetchBlogPosts(
        {
          limit: 20,
          includeDrafts: isAdmin,
        },
        token ?? undefined
      );
      setBlogPosts(res.items);
    } catch (e) { 
      console.warn('Failed to load blog posts:', e); 
    } finally { 
      setBlogLoading(false); 
    }
  }, [blogLoading, isAdmin, token]);

  const loadForumPosts = useCallback(async (reset = false) => {
    if (forumLoading) return;
    setForumLoading(true);
    try {
      const res = await fetchForumPosts({ limit: 20 }, token ?? undefined);
      setForumPosts(res.items);
    } catch (e) { 
      console.warn('Failed to load forum posts:', e); 
    } finally { 
      setForumLoading(false); 
    }
  }, [forumLoading, token]);

  useEffect(() => {
    loadBlogPosts(true);
    loadForumPosts(true);
  }, []);

  useEffect(() => {
    const blogOff = listen(AppEvents.BLOG_CHANGED, () => loadBlogPosts(true));
    const forumOff = listen(AppEvents.FORUM_CHANGED, () => loadForumPosts(true));
    return () => { 
      blogOff(); 
      forumOff(); 
    };
  }, [loadBlogPosts, loadForumPosts]);

  const onBlogRefresh = useCallback(() => {
    setBlogRefreshing(true);
    loadBlogPosts(true).finally(() => setBlogRefreshing(false));
  }, [loadBlogPosts]);

  const onForumRefresh = useCallback(() => {
    setForumRefreshing(true);
    loadForumPosts(true).finally(() => setForumRefreshing(false));
  }, [loadForumPosts]);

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
    if (blogPosts.length === 0 && !blogLoading) {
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
        data={blogPosts}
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
        refreshing={blogRefreshing}
        onRefresh={onBlogRefresh}
      />
    );
  };

  const renderForumContent = () => {
    if (forumPosts.length === 0 && !forumLoading) {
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
        data={forumPosts}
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
        refreshing={forumRefreshing}
        onRefresh={onForumRefresh}
      />
    );
  };

  return (
    <>
      {/* <ProfessionalHeader
        title="Community"
        subtitle="Connect, share, and learn together"
        icon="people"
      /> */}
      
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