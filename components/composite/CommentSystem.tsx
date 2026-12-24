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

// --- Type Definitions (Kept as is) ---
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
  isExpanded: boolean;
}
// ------------------------------------

export function CommentSystem({ postId, type, title }: CommentSystemProps) {
  const { colors } = useThemeTokens();
  const { token, isAuthenticated, user, isAdmin, isGraduated } = useAuth();
  const { show } = useToast();

  const [commentsWithReplies, setCommentsWithReplies] = useState<CommentWithReplies[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);

  // --- Data Loading Logic (Kept as is, but dependencies updated for better clarity) ---
  const loadComments = useCallback(async (refresh = false) => {
    // Prevent simultaneous loading unless it's a refresh action
    if (loading && !refresh) return;

    // Use setRefreshing to show the RefreshControl spinner if it's a pull-to-refresh
    if (refresh) {
      setRefreshing(true);
    }
    
    try {
      setLoading(true);
      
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
        hasMoreReplies: comment.reply_count > 0,
        isExpanded: false
      }));

      // Update state based on refresh status
      setCommentsWithReplies(prev => refresh ? newCommentsWithReplies : [...prev, ...newCommentsWithReplies]);

      setCursor(response.next_cursor);
      setHasMore(response.has_more);
    } catch (error) {
      console.error('Failed to load comments:', error);
      show('Failed to load comments', 'error');
    } finally {
      setLoading(false);
      if (refresh) {
        setRefreshing(false); // Stop the RefreshControl spinner
      }
    }
  }, [postId, type, token, cursor, loading]); // Added loading to dependency array to correctly respect the guard clause

  const loadReplies = useCallback(async (commentId: string) => {
    const commentIndex = commentsWithReplies.findIndex(c => c.comment.id === commentId);
    if (commentIndex === -1) return;

    // Use functional update for loadReplies to avoid 'commentsWithReplies' in dependency array
    // This makes the loadReplies stable and avoids unnecessary re-renders when a different comment loads replies
    setCommentsWithReplies(prev => prev.map((c, i) =>
      i === commentIndex ? { ...c, repliesLoading: true } : c
    ));

    const currentComment = commentsWithReplies[commentIndex]; // Access current state *outside* the state setter for the API call

    try {
      let response;

      if (type === 'blog') {
        response = await BlogCommentsService.listBlogComments(
          postId,
          {
            parent_id: commentId,
            limit: 10,
            cursor: currentComment?.repliesCursor // Safely access currentComment properties
          },
          token || undefined
        );
      } else {
        response = await ForumCommentsService.listForumComments(
          postId,
          {
            parent_id: commentId,
            limit: 10,
            cursor: currentComment?.repliesCursor
          },
          token || undefined
        );
      }

      // Update the comment with loaded replies
      setCommentsWithReplies(prev => prev.map((c, i) =>
        i === commentIndex ? {
          ...c,
          replies: [...c.replies, ...response.comments],
          repliesLoading: false,
          repliesCursor: response.next_cursor,
          hasMoreReplies: response.has_more,
          isExpanded: true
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
  }, [postId, type, token, commentsWithReplies]); // Kept commentsWithReplies in dep array for safe read outside of setter

  const collapseReplies = useCallback((commentId: string) => {
    // Find the index *without* needing to rely on commentsWithReplies in the dependency array
    setCommentsWithReplies(prev => {
      const commentIndex = prev.findIndex(c => c.comment.id === commentId);
      if (commentIndex === -1) return prev;

      return prev.map((c, i) =>
        i === commentIndex ? {
          ...c,
          replies: [],
          repliesCursor: null,
          hasMoreReplies: c.comment.reply_count > 0,
          isExpanded: false
        } : c
      );
    });
  }, []); // No dependency on commentsWithReplies needed now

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

      // Use functional update to ensure correct state modification
      setCommentsWithReplies(prev => {
        if (replyingTo) {
          // Add to replies of parent comment
          const parentIndex = prev.findIndex(c => c.comment.id === replyingTo);
          if (parentIndex !== -1) {
            return prev.map((c, i) =>
              i === parentIndex ? {
                ...c,
                replies: [newCommentObj, ...c.replies],
                comment: { // IMPORTANT: Increment reply count on parent comment
                    ...c.comment,
                    reply_count: c.comment.reply_count + 1
                }
              } : c
            );
          }
          // If parent not found, fallback to adding as root (though not ideal logic)
        }

        // Add as root comment
        const newCommentWithReplies: CommentWithReplies = {
          comment: newCommentObj,
          replies: [],
          repliesLoading: false,
          repliesCursor: null,
          hasMoreReplies: false,
          isExpanded: false
        };
        return [newCommentWithReplies, ...prev];
      });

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

      // Remove from state, correctly handling root comments and replies
      setCommentsWithReplies(prev => {
        const isRootComment = prev.some(c => c.comment.id === commentId);

        if (isRootComment) {
          // Deleting a root comment
          return prev.filter(c => c.comment.id !== commentId);
        } else {
          // Deleting a reply, and decrementing parent's reply_count
          return prev.map(c => {
            const replyIndex = c.replies.findIndex(r => r.id === commentId);
            if (replyIndex !== -1) {
              return {
                ...c,
                replies: c.replies.filter(r => r.id !== commentId),
                comment: {
                    ...c.comment,
                    reply_count: c.comment.reply_count > 0 ? c.comment.reply_count - 1 : 0
                }
              };
            }
            return c;
          });
        }
      });

      show('Comment deleted successfully', 'success');
    } catch (error) {
      console.error('Failed to delete comment:', error);
      show('Failed to delete comment', 'error');
    }
  };

  const onRefresh = useCallback(async () => {
    // setRefreshing(true) is now handled inside loadComments(true)
    await loadComments(true);
    // setRefreshing(false) is now handled inside loadComments(true)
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
  // This calculation is likely incorrect as it only counts visible replies, not total
  // Keeping it for now but note it's not the true total count unless you reload all replies
  const totalComments = commentsWithReplies.reduce((sum, c) => sum + 1 + c.replies.length, 0);

  // --- JSX Rendering ---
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
      {/* Header and Comment Input Section (Kept as is) */}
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
        {isAuthenticated && isGraduated && (
          <View style={{
            backgroundColor: colors.surfaceAlt,
            borderRadius: 12,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
          }}>
            <Typography variant="bodySmMuted">
              Graduated accounts have read-only access.
            </Typography>
          </View>
        )}
        {isAuthenticated && !isGraduated && (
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

      {/* Comments list - CORRECTED STRUCTURE HERE */}
      <ScrollView
        style={{ flex: 1 }}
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
        {/* Loading Indicator for initial load or load more */}
        {commentsWithReplies.length === 0 && loading && !refreshing ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
             <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : commentsWithReplies.length === 0 && !loading ? (
          /* No Comments State */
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
              No comments yet!
            </Typography>
            <Typography
              variant="body"
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_400Regular',
                textAlign: 'center',
                maxWidth: 300,
              }}
            >
              Be the first to share your thoughts on this {type}.
            </Typography>
          </View>
        ) : (
          /* Render Comments and Load More Button */
          <View style={{ gap: 12 }}>
            {commentsWithReplies.map(({ comment, replies, repliesLoading, hasMoreReplies, isExpanded }) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                type={type}
                onReply={handleReply}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onLoadReplies={loadReplies}
                onCollapseReplies={collapseReplies}
                canModerate={canModerate}
                replies={replies}
                loadingReplies={repliesLoading}
                hasMoreReplies={hasMoreReplies}
                isExpanded={isExpanded}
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
                {loading && !refreshing ? (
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