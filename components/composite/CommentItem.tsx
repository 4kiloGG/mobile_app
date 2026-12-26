import React, { useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { ReactionButton } from '@/components/primitives/ReactionButton';
import { useToast } from '@/components/primitives/Toast';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useCommentActions, useCommentList } from '@/hooks/useComments';
import type { CommentType, PostComment } from '@/hooks/useComments';
import { errorMessage } from '@/utils/error-message';
import { formatRelativeTime } from '@/utils/relative-time';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';

interface CommentItemProps {
  comment: PostComment;
  postId: string;
  type: CommentType;
  onReply?: (commentId: string) => void;
  canModerate?: boolean;
  level?: number; // 0 for a comment, 1 and up for its replies
}

export function CommentItem({ comment, postId, type, onReply, canModerate = false, level = 0 }: CommentItemProps) {
  const { colors } = useThemeTokens();
  const { user, isAuthenticated } = useAuth();
  const { show } = useToast();
  const { edit, editing: savingEdit, remove, removing } = useCommentActions(type, postId);
  const [isExpanded, setIsExpanded] = useState(false);
  const replies = useCommentList(type, postId, { parentId: comment.id, enabled: isExpanded });
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.body_markdown);

  const isOwner = isAuthenticated && user?.id === comment.author_user_id;
  const canEdit = isOwner || canModerate;
  const marginLeft = level * 20; // Indent nested comments

  const loadingReplies = replies.loading || replies.loadingMore || replies.refreshing;

  const handleToggleEdit = () => {
    setEditContent(comment.body_markdown);
    setIsEditing(!isEditing);
  };

  const handleSaveEdit = async () => {
    const body = editContent.trim();
    if (!body || savingEdit) return;
    try {
      await edit({ id: comment.id, body });
      setIsEditing(false);
    } catch (e) {
      show(errorMessage(e, 'Failed to save the comment'), 'error');
    }
  };

  const handleDelete = async () => {
    try {
      await remove(comment.id);
      show('Comment deleted successfully', 'success');
    } catch (e) {
      show(errorMessage(e, 'Failed to delete comment'), 'error');
    }
  };

  return (
    <View style={{ 
      marginLeft, 
      backgroundColor: colors.surfaceElevated,
      borderRadius: 16,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.borderSubtle,
    }}>
      {/* Header */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
      }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 32,
            height: 32,
            borderRadius: 16,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Typography
              style={{
                color: colors.primary,
                fontFamily: 'Inter_600SemiBold',
                fontSize: 14,
              }}
            >
              {(comment.author_name || comment.author_user_id).charAt(0).toUpperCase()}
            </Typography>
          </View>
          
          <View style={{ flex: 1 }}>
            <Typography
              variant="bodySm"
              style={{
                color: colors.charcoal,
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              {comment.author_name || 'Anonymous'}
            </Typography>
            <Typography
              variant="bodyXs"
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_400Regular',
              }}
            >
              {formatRelativeTime(comment.created_at)}
              {comment.updated_at !== comment.created_at && ' • edited'}
            </Typography>
          </View>
        </View>

        {/* Actions menu */}
        {canEdit && (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable
              onPress={handleToggleEdit}
              accessibilityLabel="Edit comment"
              style={{
                width: 32,
                height: 32,
                borderRadius: 16,
                backgroundColor: colors.surfaceAlt,
                alignItems: 'center',
                justifyContent: 'center',
                marginLeft: 8,
              }}
            >
              <Ionicons name="create-outline" size={16} color={colors.textMuted} />
            </Pressable>
            
            {(isOwner || canModerate) && (
              <Pressable
                onPress={handleDelete}
                disabled={removing}
                accessibilityLabel="Delete comment"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 16,
                  backgroundColor: colors.surfaceAlt,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginLeft: 8,
                }}
              >
                <Ionicons name="trash-outline" size={16} color={colors.statusError} />
              </Pressable>
            )}
          </View>
        )}
      </View>

      {/* Content */}
      {isEditing ? (
        <View>
          <TextInput
            value={editContent}
            onChangeText={setEditContent}
            multiline
            style={{
              backgroundColor: colors.surface,
              borderRadius: 12,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
              color: colors.charcoal,
              fontSize: 14,
              fontFamily: 'Inter_400Regular',
              minHeight: 80,
              textAlignVertical: 'top',
            }}
            placeholder="Edit your comment..."
            placeholderTextColor={colors.textMuted}
          />
          
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginTop: 12,
            gap: 8,
          }}>
            <Pressable
              onPress={handleToggleEdit}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <Typography
                variant="bodySm"
                style={{
                  color: colors.textMuted,
                  fontFamily: 'Inter_500Medium',
                }}
              >
                Cancel
              </Typography>
            </Pressable>
            
            <Pressable
              onPress={handleSaveEdit}
              disabled={!editContent.trim() || savingEdit}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 12,
                backgroundColor: colors.primary,
              }}
            >
              <Typography
                variant="bodySm"
                style={{
                  color: 'white',
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                Save
              </Typography>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={{ marginBottom: 12 }}>
          <MarkdownRenderer content={comment.body_markdown} />
        </View>
      )}

      {/* Actions */}
      {!isEditing && (
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            {/* The API has no reactions for blog comments. */}
            {type === 'forum' && (
              <ReactionButton itemId={comment.id} itemType="forum_comment" size="sm" showCounts={true} />
            )}
            
            {onReply && level < 2 && ( // Limit nesting depth
              <Pressable
                onPress={() => onReply(comment.id)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}
              >
                <Ionicons name="chatbubble-outline" size={14} color={colors.textMuted} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    marginLeft: 4,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  Reply
                </Typography>
              </Pressable>
            )}

            {comment.reply_count > 0 && level < 3 && (
              <Pressable
                onPress={() => {
                  if (!isExpanded) setIsExpanded(true);
                  else if (replies.error && replies.items.length === 0) void replies.refresh();
                  else if (replies.hasMore) void replies.loadMore();
                  else setIsExpanded(false);
                }}
                disabled={loadingReplies}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                }}
              >
                <Ionicons 
                  name={
                    loadingReplies 
                      ? "time-outline" 
                      : isExpanded && !replies.hasMore 
                      ? "chevron-up-outline"
                      : "chevron-down-outline"
                  } 
                  size={14} 
                  color={colors.primary} 
                />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.primary,
                    marginLeft: 4,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {loadingReplies 
                    ? 'Loading...' 
                    : replies.error
                    ? `${replies.error.message} Tap to retry.`
                    : isExpanded && !replies.hasMore 
                    ? 'Collapse replies'
                    : isExpanded
                    ? `Load more replies`
                    : `View ${comment.reply_count} ${comment.reply_count === 1 ? 'reply' : 'replies'}`
                  }
                </Typography>
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Nested replies */}
      {isExpanded && replies.items.length > 0 && (
        <View style={{ marginTop: 16 }}>
          {replies.items.map(reply => (
            <CommentItem
              key={reply.id}
              comment={reply}
              postId={postId}
              type={type}
              onReply={onReply}
              canModerate={canModerate}
              level={level + 1}
            />
          ))}
        </View>
      )}
    </View>
  );
}
