import React from 'react';
import { View, ScrollView, Animated } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { fetchBlogPost } from '@/services/blog';
import { updateBlogPost, deleteBlogPost } from '@/services/blog/admin';
import { CommentSystem } from '@/components/composite/CommentSystem';
import { DetailPageHeader } from '@/components/composite/DetailPageHeader';
import { DetailPageLoading } from '@/components/composite/DetailPageLoading';
import { DetailPageError } from '@/components/composite/DetailPageError';
import { BlogPostContent } from '@/components/composite/BlogPostContent';
import { useDetailPage } from '@/hooks/useDetailPage';
import { contentKeys } from '@/services/cache/keys-content';
import { blogGradients, getGradientByString } from '@/utils/gradients';

export default function BlogDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useThemeTokens();
  const router = useRouter();
  
  const {
    item: post,
    loading,
    error,
    publishing,
    deleting,
    fadeAnim,
    slideAnim,
    canManage,
    handleBack,
    handleShare,
    handlePublish,
    confirmDelete,
  } = useDetailPage({
    itemId: slug!,
    queryKey: contentKeys.blog.post(slug!),
    listKey: contentKeys.blog.lists(),
    loadItem: fetchBlogPost,
    updateItem: updateBlogPost,
    deleteItem: deleteBlogPost,
    shareTitle: "Check out this blog post",
    shareUrl: `https://yourapp.com/blog/${slug}`,
    deleteConfirmTitle: "Delete Blog Post",
    deleteConfirmMessage: "Are you sure you want to delete this blog post? This action cannot be undone.",
    fallbackRoute: '/community',
  });

  // Gradient selection based on post slug
  const gradient = getGradientByString(slug || 'default', blogGradients);

  const handleEdit = () => {
    if (!post) return;
    router.push(`/community/blog/edit/${post.id}` as any);
  };

  // Loading State
  if (loading) {
    return (
      <DetailPageLoading
        gradient={gradient}
        onBack={handleBack}
        loadingText="Loading blog post..."
      />
    );
  }

  // Error State
  if (!post) {
    return (
      <DetailPageError
        gradient={gradient}
        onBack={handleBack}
        title={error ? 'Could Not Load Post' : 'Blog Post Not Found'}
        description={error ?? "The blog post you're looking for doesn't exist or has been removed."}
        icon="document-outline"
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <DetailPageHeader
        gradient={gradient}
        heroImageUrl={post.hero_image_url ?? undefined}
        onBack={handleBack}
        onShare={handleShare}
        canManage={Boolean(canManage)}
        onEdit={handleEdit}
        onDelete={confirmDelete}
        deleting={deleting}
      />

      {/* Content */}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            padding: 20,
            marginTop: -40,
          }}
        >
          {/* Content Card */}
          <BlogPostContent
            post={post}
            gradient={gradient}
            canManage={Boolean(canManage)}
            onPublish={handlePublish}
            publishing={publishing}
          />

          {/* Comments Section */}
          <CommentSystem 
            postId={post.id} 
            type="blog"
            title="Comments"
            commentCount={post.comment_count}
          />
        </Animated.View>
      </ScrollView>
    </View>
  );
}
