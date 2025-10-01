import React, { useState, useCallback, useEffect } from 'react';
import { View, ScrollView, TextInput, Pressable, RefreshControl, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { CommentItem } from '@/components/composite/CommentItem';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import * as BlogCommentsService from '@/services/blog/comments';
import * as ForumCommentsService from '@/services/forum/comments';

type CommentSystemType = 'blog' | 'forum';

interface CommentSystemProps {
  postId: string;
  type: CommentSystemType;
  title?: string;
}

interface CommentWithReplies {
  comment: BlogCommentsService.BlogComment | ForumCommentsService.ForumComment;
  replies: (BlogCommentsService.BlogComment | ForumCommentsService.ForumComment)[];
  repliesLoading: boolean;
  repliesCursor: string | null;
  hasMoreReplies: boolean;
}

export function CommentSystem({ postId, type, title }: CommentSystemProps) {
  const { colors } = useThemeTokens();
  const { token, isAuthenticated, user, isAdmin } = useAuth();
  const { show } = useToast();
  
  const [commentsWithReplies, setCommentsWithReplies] = useState<CommentWithReplies[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  const loadComments = useCallback(async (refresh = false) => {
    if (loading && !refresh) return;
    
    try {
      setLoading(true);
      if (refresh) {
        setCursor(null);
        setHasMore(true);
      }

      const currentCursor = refresh ? null : cursor;
      let response;

      if (type === 'blog') {
        response = await BlogCommentsService.listBlogComments(
          postId, 
          { limit: 20, cursor: currentCursor },
          token || undefined
        );
      } else {
        response = await ForumCommentsService.listForumComments(
          postId,
          { limit: 20, cursor: currentCursor }
        );
      }

      const newCommentsWithReplies = response.comments.map(comment => ({
        comment,
        replies: [],
        repliesLoading: false,
        repliesCursor: null,
        hasMoreReplies: comment.reply_count > 0
      }));

      if (refresh) {
        setCommentsWithReplies(newCommentsWithReplies);
      } else {
        setCommentsWithReplies(prev => [...prev, ...newCommentsWithReplies]);
      }

      setCursor(response.next_cursor);
      setHasMore(response.has_more);
    } catch (error) {
      console.error('Failed to load comments:', error);
      show('Failed to load comments', 'error');
    } finally {
      setLoading(false);
    }
  }, [postId, type, token, cursor, loading]);

  const loadReplies = useCallback(async (commentId: string) => {
    const commentIndex = commentsWithReplies.findIndex(c => c.comment.id === commentId);
    if (commentIndex === -1) return;

    try {
      // Set loading state
      setCommentsWithReplies(prev => prev.map((c, i) => 
        i === commentIndex ? { ...c, repliesLoading: true } : c
      ));

      const currentComment = commentsWithReplies[commentIndex];
      let response;

      if (type === 'blog') {
        response = await BlogCommentsService.listBlogComments(
          postId,
          { 
            parent_id: commentId, 
            limit: 10, 
            cursor: currentComment.repliesCursor 
          },
          token || undefined
        );
      } else {
        response = await ForumCommentsService.listForumComments(
          postId,
          { 
            parent_id: commentId, 
            limit: 10, 
            cursor: currentComment.repliesCursor 
          }
        );
      }

      // Update the comment with loaded replies
      setCommentsWithReplies(prev => prev.map((c, i) => 
        i === commentIndex ? {
          ...c,
          replies: [...c.replies, ...response.comments],
          repliesLoading: false,
          repliesCursor: response.next_cursor,
          hasMoreReplies: response.has_more
        } : c
      ));
    } catch (error) {
      console.error('Failed to load replies:', error);
      show('Failed to load replies', 'error');
      
      // Reset loading state
      setCommentsWithReplies(prev => prev.map((c, i) => 
        i === commentIndex ? { ...c, repliesLoading: false } : c
      ));
    }
  }, [postId, type, token, commentsWithReplies]);

  const handleCreateComment = async () => {
    if (!newComment.trim() || !token || !isAuthenticated || submitting) return;

    try {
      setSubmitting(true);
      let newCommentObj;

      if (type === 'blog') {
        newCommentObj = await BlogCommentsService.createBlogComment(
          postId,
          { 
            body_markdown: newComment.trim(),
            parent_id: replyingTo 
          },
          token
        );
      } else {
        newCommentObj = await ForumCommentsService.createForumComment(
          postId,
          { 
            body_markdown: newComment.trim(),
            parent_id: replyingTo 
          },
          token
        );
      }

      if (replyingTo) {
        // Add to replies of parent comment
        const parentIndex = commentsWithReplies.findIndex(c => c.comment.id === replyingTo);
        if (parentIndex !== -1) {
          setCommentsWithReplies(prev => prev.map((c, i) => 
            i === parentIndex ? {
              ...c,
              replies: [newCommentObj, ...c.replies]
            } : c
          ));
        }
      } else {
        // Add as root comment
        const newCommentWithReplies = {
          comment: newCommentObj,
          replies: [],
          repliesLoading: false,
          repliesCursor: null,
          hasMoreReplies: false
        };
        setCommentsWithReplies(prev => [newCommentWithReplies, ...prev]);
      }

      setNewComment('');
      setReplyingTo(undefined);
      show('Comment posted successfully!', 'success');
    } catch (error) {
      console.error('Failed to post comment:', error);
      show('Failed to post comment', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = (commentId: string) => {
    setReplyingTo(commentId);
  };

  const handleEdit = (commentId: string) => {
    // TODO: Implement edit functionality
    show('Edit functionality coming soon', 'info');
  };

  const handleDelete = async (commentId: string) => {
    if (!token || !isAuthenticated) return;

    try {
      if (type === 'blog') {
        await BlogCommentsService.deleteBlogComment(commentId, token);
      } else {
        await ForumCommentsService.deleteForumComment(commentId, token);
      }

      // Remove from state
      setCommentsWithReplies(prev => 
        prev.map(c => ({
          ...c,
          replies: c.replies.filter(r => r.id !== commentId)
        })).filter(c => c.comment.id !== commentId)
      );

      show('Comment deleted successfully', 'success');
    } catch (error) {
      console.error('Failed to delete comment:', error);
      show('Failed to delete comment', 'error');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadComments(true);
    setRefreshing(false);
  }, [loadComments]);

  const loadMoreComments = useCallback(() => {
    if (hasMore && !loading) {
      loadComments(false);
    }
  }, [hasMore, loading, loadComments]);

  // Initial load
  useEffect(() => {
    loadComments(true);
  }, [postId, type]);

  const canModerate = isAdmin;
  const totalComments = commentsWithReplies.reduce((sum, c) => sum + 1 + c.replies.length, 0);

  return (
    <View style={{
      backgroundColor: colors.surfaceElevated,
      borderRadius: 20,
      marginTop: 20,
      shadowColor: colors.shadowTint,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 6,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    }}>
      {/* Header */}
      <View style={{
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: colors.borderSubtle,
      }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 16,
        }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name="chatbubbles-outline" size={16} color={colors.primary} />
          </View>
          <Typography
            variant="headingSm"
            style={{
              color: colors.charcoal,
              fontFamily: 'Inter_700Bold',
            }}
          >
            {title || (type === 'blog' ? 'Comments' : 'Discussion')} ({totalComments})
          </Typography>
        </View>
        
        {/* Comment input */}
        {isAuthenticated && (
          <View style={{
            backgroundColor: colors.surface,
            borderRadius: 16,
            padding: 16,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
          }}>
            {replyingTo && (
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: 12,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: colors.primary + '10',
                borderRadius: 12,
              }}>
                <Ionicons name="return-down-forward" size={16} color={colors.primary} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.primary,
                    marginLeft: 8,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  Replying to comment
                </Typography>
                <Pressable
                  onPress={() => setReplyingTo(undefined)}
                  style={{ marginLeft: 'auto' }}
                >
                  <Ionicons name="close" size={16} color={colors.primary} />
                </Pressable>
              </View>
            )}
            
            <TextInput
              value={newComment}
              onChangeText={setNewComment}
              placeholder={type === 'blog' ? "Share your thoughts..." : "Join the discussion..."}
              placeholderTextColor={colors.textMuted}
              multiline
              style={{
                color: colors.charcoal,
                fontSize: 14,
                fontFamily: 'Inter_400Regular',
                minHeight: 80,
                textAlignVertical: 'top',
              }}
            />
            
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: 12,
            }}>
              <Typography
                variant="bodyXs"
                style={{
                  color: colors.textMuted,
                  fontFamily: 'Inter_400Regular',
                }}
              >
                Supports Markdown
              </Typography>
              
              <Pressable
                onPress={handleCreateComment}
                disabled={!newComment.trim() || submitting}
                style={{
                  backgroundColor: newComment.trim() && !submitting ? colors.primary : colors.surfaceAlt,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                {submitting && (
                  <ActivityIndicator size="small" color="white" style={{ marginRight: 8 }} />
                )}
                <Typography
                  variant="bodySm"
                  style={{
                    color: newComment.trim() && !submitting ? 'white' : colors.textMuted,
                    fontFamily: 'Inter_600SemiBold',
                  }}
                >
                  {replyingTo ? 'Reply' : 'Post'}
                </Typography>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* Comments list */}
      <ScrollView
        style={{ maxHeight: 600 }}
        contentContainerStyle={{ 
          padding: 20,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {commentsWithReplies.length === 0 && !loading ? (
          <View style={{
            alignItems: 'center',
            justifyContent: 'center',
            paddingVertical: 40,
          }}>
            <View style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 16,
            }}>
              <Ionicons name="chatbubbles-outline" size={28} color={colors.textMuted} />
            </View>
            <Typography
              variant="headingSm"
              style={{
                color: colors.charcoal,
                fontFamily: 'Inter_600SemiBold',
                marginBottom: 8,
              }}
            >
              {type === 'blog' ? 'No comments yet' : 'No replies yet'}
            </Typography>
            <Typography
              variant="bodyMd"
              style={{
                color: colors.textMuted,
                textAlign: 'center',
                lineHeight: 20,
              }}
            >
              {type === 'blog' ? 'Be the first to share your thoughts!' : 'Start the conversation!'}
            </Typography>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {commentsWithReplies.map(({ comment, replies, repliesLoading }) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                type={type}
                onReply={handleReply}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onLoadReplies={loadReplies}
                canModerate={canModerate}
                replies={replies}
                loadingReplies={repliesLoading}
              />
            ))}
            
            {/* Load more button */}
            {hasMore && (
              <Pressable
                onPress={loadMoreComments}
                disabled={loading}
                style={{
                  backgroundColor: colors.surfaceAlt,
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginTop: 8,
                }}
              >
                {loading ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Typography
                    variant="bodySm"
                    style={{
                      color: colors.primary,
                      fontFamily: 'Inter_600SemiBold',
                    }}
                  >
                    Load More Comments
                  </Typography>
                )}
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}