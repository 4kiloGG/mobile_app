import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { listResourceComments, createResourceComment } from '@/services/courses';

const ROOT_LIMIT = 10;
const REPLY_LIMIT = 4;

type ThreadState = Record<string, {
  items: any[];
  cursor: string | null;
  loading: boolean;
  hasMore: boolean;
}>;

type ExpandedState = Record<string, boolean>;

type ResourceCommentsSectionProps = {
  resourceId: string;
};

export default function ResourceCommentsSection({ resourceId }: ResourceCommentsSectionProps) {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [rootComments, setRootComments] = useState<any[]>([]);
  const [rootCursor, setRootCursor] = useState<string | null>(null);
  const [rootLoading, setRootLoading] = useState(true);
  const [rootError, setRootError] = useState<string | null>(null);
  const [rootHasMore, setRootHasMore] = useState(true);

  const [replies, setReplies] = useState<ThreadState>({});
  const [expanded, setExpanded] = useState<ExpandedState>({});

  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const fetchRootComments = useCallback(async (cursor: string | null = null) => {
    if (!token) return;
    setRootLoading(true);
    try {
      const data: any = await listResourceComments(token, resourceId, cursor ?? undefined, ROOT_LIMIT, undefined);
      const items = Array.isArray(data) ? data : (data?.items || []);
      const next = Array.isArray(data) ? null : (data?.next_cursor || null);
      setRootComments(prev => (cursor ? [...prev, ...items] : items));
      setRootCursor(next);
      setRootHasMore(Boolean(next));
      setRootError(null);
    } catch (error) {
      setRootError('Failed to load comments');
    } finally {
      setRootLoading(false);
    }
  }, [token, resourceId]);

  useEffect(() => {
    setRootComments([]);
    setRootCursor(null);
    setRootHasMore(true);
    fetchRootComments(null);
  }, [fetchRootComments]);

  const fetchReplies = async (parentId: string, cursor: string | null = null) => {
    if (!token) return;
    setReplies(prev => ({
      ...prev,
      [parentId]: {
        ...(prev[parentId] || { items: [], cursor: null, loading: false, hasMore: true }),
        loading: true,
      },
    }));

    try {
      const data: any = await listResourceComments(token, resourceId, cursor ?? undefined, REPLY_LIMIT, parentId);
      const items = Array.isArray(data) ? data : (data?.items || []);
      const next = Array.isArray(data) ? null : (data?.next_cursor || null);
      setReplies(prev => ({
        ...prev,
        [parentId]: {
          items: cursor ? [...(prev[parentId]?.items || []), ...items] : items,
          cursor: next,
          loading: false,
          hasMore: Boolean(next),
        },
      }));
    } catch (error) {
      setReplies(prev => ({
        ...prev,
        [parentId]: {
          ...(prev[parentId] || { items: [], cursor: null, loading: false, hasMore: false }),
          loading: false,
        },
      }));
    }
  };

  const handleToggleReplies = (comment: any) => {
    setExpanded(prev => ({ ...prev, [comment.id]: !prev[comment.id] }));
    if (!expanded[comment.id] && (!replies[comment.id] || replies[comment.id].items.length === 0)) {
      fetchReplies(comment.id);
    }
  };

  const handlePost = async () => {
    const trimmed = commentBody.trim();
    if (!trimmed || posting || !token) return;

    setPosting(true);
    try {
      await createResourceComment(token, resourceId, { body: trimmed, parent_id: replyTo || undefined });
      setCommentBody('');
      setReplyTo(null);

      if (replyTo) {
        fetchReplies(replyTo);
      } else {
        fetchRootComments(null);
      }
    } catch (error) {
      // TODO: surface user-facing error feedback once global toast system is ready
    } finally {
      setPosting(false);
    }
  };

  type ThreadCommentItemProps = {
    comment: any;
    depth?: number;
  };

  function ThreadCommentItem({ comment, depth = 0 }: ThreadCommentItemProps) {
    return (
      <View style={{ marginBottom: 12, marginLeft: depth * 16, padding: 12, backgroundColor: colors.surface, borderRadius: 8 }}>
        <Text style={{ fontWeight: '600', color: colors.charcoal }}>{comment.author}</Text>
        <Text style={{ color: colors.charcoal }}>{comment.body}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
          <TouchableOpacity onPress={() => setReplyTo(comment.id)}>
            <Text style={{ color: colors.primary, fontSize: 12, marginRight: 12 }}>Reply</Text>
          </TouchableOpacity>
          {comment.reply_count > 0 && (
            <TouchableOpacity onPress={() => handleToggleReplies(comment)}>
              <Text style={{ color: colors.primary, fontSize: 12 }}>
                {expanded[comment.id] ? 'Hide replies' : `View ${comment.reply_count} repl${comment.reply_count === 1 ? 'y' : 'ies'}`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        {expanded[comment.id] && (
          <View style={{ marginTop: 8 }}>
            {replies[comment.id]?.items.map((reply: any) => (
              <ThreadCommentItem key={reply.id} comment={reply} depth={depth + 1} />
            ))}
            {replies[comment.id]?.loading && <ActivityIndicator size="small" style={{ marginLeft: 16 }} />}
            {replies[comment.id]?.hasMore && !replies[comment.id]?.loading && (
              <TouchableOpacity onPress={() => fetchReplies(comment.id, replies[comment.id].cursor)} style={{ marginLeft: 16, marginTop: 4 }}>
                <Text style={{ color: colors.primary, fontSize: 12 }}>See more replies</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    );
  }

  const repliedComment = replyTo
    ? rootComments.find(comment => comment.id === replyTo) || Object.values(replies).flatMap(thread => thread.items).find(comment => comment.id === replyTo)
    : null;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={{ flexDirection: 'column', paddingVertical: 12, borderTopWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.bg }}>
        {replyTo && repliedComment && (
          <View style={{ marginBottom: 4, padding: 8, backgroundColor: colors.surface, borderRadius: 8 }}>
            <Text style={{ color: colors.primary, fontWeight: '600' }}>Replying to: {repliedComment.author}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }} numberOfLines={2}>{repliedComment.body}</Text>
            <TouchableOpacity onPress={() => setReplyTo(null)} style={{ marginTop: 4 }}>
              <Text style={{ color: colors.primary, fontSize: 12 }}>Cancel Reply</Text>
            </TouchableOpacity>
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TextInput
            value={commentBody}
            onChangeText={setCommentBody}
            placeholder={replyTo ? 'Reply...' : 'Add a comment...'}
            placeholderTextColor={colors.textMuted}
            style={{ flex: 1, borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: 8, padding: 8, backgroundColor: colors.surface, color: colors.charcoal }}
          />
          <TouchableOpacity
            onPress={handlePost}
            disabled={posting || !commentBody.trim()}
            style={{
              marginLeft: 8,
              backgroundColor: colors.primary,
              padding: 10,
              borderRadius: 8,
              opacity: posting || !commentBody.trim() ? 0.6 : 1,
            }}
          >
            <Text style={{ color: 'white', fontWeight: '600' }}>{posting ? '...' : 'Post'}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={{ fontSize: 18, fontWeight: '600', color: colors.charcoal, marginBottom: 8, marginTop: 12 }}>Comments</Text>
      <View style={{ maxHeight: 420 }}>
        {rootLoading && rootComments.length === 0 ? (
          <ActivityIndicator />
        ) : rootError ? (
          <Text style={{ color: colors.textMuted }}>{rootError}</Text>
        ) : (
          <FlatList
            data={rootComments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <ThreadCommentItem comment={item} />}
            contentContainerStyle={{ paddingBottom: 16 }}
            onEndReached={() => {
              if (rootHasMore && !rootLoading) {
                fetchRootComments(rootCursor);
              }
            }}
            onEndReachedThreshold={0.5}
            ListFooterComponent={
              rootLoading && rootComments.length > 0 ? (
                <ActivityIndicator />
              ) : rootComments.length === 0 ? (
                <Text style={{ color: colors.textMuted, textAlign: 'center', marginTop: 8 }}>No comments yet.</Text>
              ) : null
            }
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
