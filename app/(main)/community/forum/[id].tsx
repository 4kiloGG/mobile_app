import React from 'react';
import { View, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { fetchForumPost } from '@/services/forum';
import { deleteForumPost } from '@/services/forum/mutations';
import { CommentSystem } from '@/components/composite/CommentSystem';
import { DetailPageHeader } from '@/components/composite/DetailPageHeader';
import { DetailPageLoading } from '@/components/composite/DetailPageLoading';
import { DetailPageError } from '@/components/composite/DetailPageError';
import { ForumPostContent } from '@/components/composite/ForumPostContent';
import { ForumHeaderInfo } from '@/components/composite/ForumHeaderInfo';
import { useDetailPage } from '@/hooks/useDetailPage';
import { contentKeys } from '@/services/cache/keys-content';
import { forumGradients, getGradientByString, getCategoryIcon } from '@/utils/gradients';

export default function ForumDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useThemeTokens();
  const router = useRouter();
  
  const {
    item: post,
    loading,
    error,
    deleting,
    fadeAnim,
    slideAnim,
    canManage,
    handleBack,
    handleShare,
    confirmDelete,
  } = useDetailPage({
    itemId: id!,
    queryKey: contentKeys.forum.post(id!),
    listKey: contentKeys.forum.lists(),
    loadItem: fetchForumPost,
    deleteItem: deleteForumPost,
    shareTitle: "Check out this forum discussion",
    shareUrl: `https://yourapp.com/forum/${id}`,
    deleteConfirmTitle: "Delete Discussion",
    deleteConfirmMessage: "Are you sure you want to delete this discussion? This action cannot be undone.",
    fallbackRoute: '/community',
  });

  // Gradient selection based on post ID
  const gradient = getGradientByString(id || 'default', forumGradients);
  const categoryIcon = post ? getCategoryIcon(post.category) : 'chatbubble-outline';

  const handleEdit = () => {
    if (!post) return;
    router.push(`/community/forum/edit/${post.id}` as any);
  };

  // Loading State
  if (loading) {
    return (
      <DetailPageLoading
        gradient={gradient}
        onBack={handleBack}
        loadingText="Loading discussion..."
      />
    );
  }

  // Error State
  if (!post) {
    return (
      <DetailPageError
        gradient={gradient}
        onBack={handleBack}
        title={error ? 'Could Not Load Discussion' : 'Discussion Not Found'}
        description={error ?? "The discussion you're looking for doesn't exist or has been removed."}
        icon="chatbubbles-outline"
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header */}
      <DetailPageHeader
        gradient={gradient}
        onBack={handleBack}
        onShare={handleShare}
        canManage={Boolean(canManage)}
        onEdit={handleEdit}
        onDelete={confirmDelete}
        deleting={deleting}
      >
        <ForumHeaderInfo
          post={post}
          gradient={gradient}
          fadeAnim={fadeAnim}
          slideAnim={slideAnim}
          categoryIcon={categoryIcon}
          commentCount={post.comment_count ?? 0}
        />
      </DetailPageHeader>

      {/* Content */}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <ForumPostContent
          post={post}
          gradient={gradient}
          fadeAnim={fadeAnim}
          slideAnim={slideAnim}
          categoryIcon={categoryIcon}
          commentCount={post.comment_count ?? 0}
        />

        {/* Enhanced Comments Section */}
        <View style={{ paddingHorizontal: 20 }}>
          <CommentSystem 
            postId={post.id} 
            type="forum"
            title="Discussion"
            commentCount={post.comment_count}
          />
        </View>
      </ScrollView>
    </View>
  );
}
