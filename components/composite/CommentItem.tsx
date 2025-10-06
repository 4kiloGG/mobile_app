import React, { useState } from 'react';
import { View, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { ReactionButton, TopReactions } from '@/components/primitives/ReactionButton';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatRelativeTime } from '@/utils/relative-time';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';

type CommentType = 'blog' | 'forum';

interface BaseComment {
  id: string;
  post_id: string;
  author_user_id: string;
  author_name?: string;
  body_markdown: string;
  created_at: string;
  updated_at: string;
  reply_count: number;
  parent_id?: string | null;
}

interface BlogCommentData extends BaseComment {
  // Blog-specific fields if any
}

interface ForumCommentData extends BaseComment {
  depth: number;
}

interface CommentItemProps {
  comment: BlogCommentData | ForumCommentData;
  type: CommentType;
  onReply?: (commentId: string) => void;
  onEdit?: (commentId: string) => void;
  onDelete?: (commentId: string) => void;
  onLoadReplies?: (commentId: string) => void;
  onCollapseReplies?: (commentId: string) => void;
  canModerate?: boolean;
  level?: number; // For nested comments (blog only)
  replies?: (BlogCommentData | ForumCommentData)[];
  loadingReplies?: boolean;
  hasMoreReplies?: boolean;
  isExpanded?: boolean;
}

export function CommentItem({ 
  comment, 
  type, 
  onReply, 
  onEdit, 
  onDelete,
  onLoadReplies,
  onCollapseReplies,
  canModerate = false,
  level = 0,
  replies = [],
  loadingReplies = false,
  hasMoreReplies = false,
  isExpanded = false
}: CommentItemProps) {
  const { colors } = useThemeTokens();
  const { user, isAuthenticated } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.body_markdown);

  const isOwner = isAuthenticated && user?.id === comment.author_user_id;
  const canEdit = isOwner || canModerate;
  const marginLeft = level * 20; // Indent nested comments

  const handleSaveEdit = () => {
    // TODO: Implement edit functionality
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setEditContent(comment.body_markdown);
    setIsEditing(false);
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
              onPress={() => setIsEditing(!isEditing)}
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
                onPress={() => onDelete?.(comment.id)}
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
              onPress={handleCancelEdit}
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
            <ReactionButton
              itemId={comment.id}
              itemType={type === 'blog' ? 'blog_comment' : 'forum_comment'}
              size="sm"
              showCounts={true}
            />
            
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

            {/* Show replies button if there are replies and level allows */}
            {comment.reply_count > 0 && level < 3 && (onLoadReplies || onCollapseReplies) && (
              <Pressable
                onPress={() => {
                  if (isExpanded && !hasMoreReplies && onCollapseReplies) {
                    onCollapseReplies(comment.id);
                  } else if (onLoadReplies) {
                    onLoadReplies(comment.id);
                  }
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
                      : isExpanded && !hasMoreReplies 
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
                    : isExpanded && !hasMoreReplies 
                    ? 'Collapse replies'
                    : hasMoreReplies && isExpanded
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
      {replies.length > 0 && isExpanded && (
        <View style={{ marginTop: 16 }}>
          {replies.map((reply, index) => (
            <CommentItem
              key={`${reply.id}-${level}-${index}`} // Unique key based on id, level, and index
              comment={reply}
              type={type}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
              onLoadReplies={onLoadReplies}
              onCollapseReplies={onCollapseReplies}
              canModerate={canModerate}
              level={level + 1}
              loadingReplies={false} // Each reply manages its own loading
              hasMoreReplies={false} // Individual replies don't have sub-replies in this context
              isExpanded={false} // Individual replies start collapsed
            />
          ))}
        </View>
      )}
    </View>
  );
}   