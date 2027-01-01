import React, { useState } from 'react';
import { View, ScrollView, TextInput, Pressable, RefreshControl, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { CommentItem } from '@/components/composite/CommentItem';
import { LoadError } from '@/components/composite/LoadError';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import { useCommentActions, useCommentList } from '@/hooks/useComments';
import type { CommentType } from '@/hooks/useComments';
import { errorMessage } from '@/utils/error-message';

interface CommentSystemProps {
  postId: string;
  type: CommentType;
  title?: string;
  /** The post's `comment_count`, replies included. */
  commentCount: number;
}

export function CommentSystem({ postId, type, title, commentCount }: CommentSystemProps) {
  const { colors } = useThemeTokens();
  const { isAuthenticated, isAdmin, isGraduated } = useAuth();
  const { show } = useToast();
  const { items, loading, refreshing, loadingMore, error, hasMore, isEmpty, refresh, loadMore } = useCommentList(type, postId);
  const { add, adding } = useCommentActions(type, postId);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | undefined>(undefined);

  const handleCreateComment = async () => {
    const body = newComment.trim();
    if (!body || adding) return;
    try {
      await add({ body, parentId: replyingTo });
      setNewComment('');
      setReplyingTo(undefined);
      show('Comment posted successfully!', 'success');
    } catch (e) {
      const message = errorMessage(e, 'Failed to post comment');
      show(message === 'post_locked' ? 'This discussion is locked.' : message, 'error');
    }
  };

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
            {title || (type === 'blog' ? 'Comments' : 'Discussion')} ({commentCount})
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
                <Pressable accessibilityRole="button" accessibilityLabel="Cancel reply"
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
                disabled={!newComment.trim() || adding}
                style={{
                  backgroundColor: newComment.trim() && !adding ? colors.primary : colors.surfaceAlt,
                  paddingHorizontal: 16,
                  paddingVertical: 8,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                }}
              >
                {adding && (
                  <ActivityIndicator size="small" color="white" style={{ marginRight: 8 }} />
                )}
                <Typography
                  variant="bodySm"
                  style={{
                    color: newComment.trim() && !adding ? 'white' : colors.textMuted,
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
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 20,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: 40 }}>
             <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : error && items.length === 0 ? (
          <LoadError message={error.message} onRetry={refresh} />
        ) : isEmpty ? (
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
            {items.map(comment => (
              <CommentItem
                key={comment.id}
                comment={comment}
                postId={postId}
                type={type}
                onReply={isGraduated ? undefined : setReplyingTo}
                canModerate={isAdmin}
              />
            ))}

            {/* Load more button */}
            {hasMore && (
              <Pressable
                onPress={loadMore}
                disabled={loadingMore}
                style={{
                  backgroundColor: colors.surfaceAlt,
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                  borderRadius: 12,
                  alignItems: 'center',
                  marginTop: 8,
                }}
              >
                {loadingMore ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Typography
                    variant="bodySm"
                    style={{
                      color: colors.primary,
                      fontFamily: 'Inter_600SemiBold',
                    }}
                  >
                    {error ? `${error.message} Tap to retry.` : 'Load More Comments'}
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
