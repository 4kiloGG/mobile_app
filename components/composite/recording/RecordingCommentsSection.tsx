import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { listRecordingComments, createRecordingComment } from '@/services/recordingComments';

async function fetchComments(recordingId: string, token?: string) {
  return await listRecordingComments(recordingId, token);
}
async function postComment(recordingId: string, body: string, parentId?: string, token?: string) {
  return await createRecordingComment(recordingId, body, parentId, token);
}

function CommentItem({ comment, onReply, highlightId }: { comment: any; onReply: (id: string) => void; highlightId?: string }) {
  const { colors } = useThemeTokens();
  return (
  <View style={{ marginBottom: 12, padding: 12, backgroundColor: comment.id === highlightId ? colors.surface : colors.surface, borderRadius: 8, borderWidth: comment.id === highlightId ? 1 : 0, borderColor: colors.primary, opacity: comment.id === highlightId ? 0.95 : 1 }}>
      <Text style={{ fontWeight: '600', color: colors.charcoal }}>{comment.author}</Text>
      <Text style={{ color: colors.charcoal }}>{comment.body}</Text>
      <TouchableOpacity onPress={() => onReply(comment.id)} style={{ marginTop: 4 }}>
        <Text style={{ color: colors.primary, fontSize: 12 }}>Reply</Text>
      </TouchableOpacity>
      {comment.replies && comment.replies.length > 0 && (
        <View style={{ marginLeft: 16, marginTop: 8 }}>
          {comment.replies.map((reply: any) => (
            <CommentItem key={reply.id} comment={reply} onReply={onReply} highlightId={highlightId} />
          ))}
        </View>
      )}
    </View>
  );
}

export default function RecordingCommentsSection({ recordingId }: { recordingId: string }) {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Recursive find for reply context (supports nested replies)
  function findCommentById(list: any[], id: string): any | null {
    for (const c of list) {
      if (c.id === id) return c;
      if (c.replies && c.replies.length) {
        const found = findCommentById(c.replies, id);
        if (found) return found;
      }
    }
    return null;
  }
  const repliedComment = replyTo ? findCommentById(comments, replyTo) : null;

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      try {
  const data = await fetchComments(recordingId, token || undefined);
        if (mounted) setComments(data);
      } catch (e: any) {
        if (mounted) setError('Failed to load comments');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [recordingId]);

  async function handlePost() {
    const trimmed = commentBody.trim();
    if (!trimmed || posting) return;
    setLocalError(null);
    setPosting(true);
    try {
      await postComment(recordingId, trimmed, replyTo || undefined, token || undefined);
      setCommentBody('');
      setReplyTo(null);
  const data = await fetchComments(recordingId, token || undefined);
      setComments(data);
    } catch (e) {
      const msg = (e as any)?.message || 'Failed to post comment';
      setLocalError(msg);
    } finally {
      setPosting(false);
    }
  }

  function handleReply(id: string) {
    setReplyTo(id);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{}}>
      {/* Comment form just below audio, above comments */}
      <View style={{ flexDirection: 'column', paddingVertical: 12, borderTopWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.bg }}>
        {localError && (
          <Text style={{ color: colors.accent || colors.primary, fontSize: 12, marginBottom: 4 }}>{localError}</Text>
        )}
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
          <TouchableOpacity onPress={handlePost} disabled={posting || !commentBody.trim()} style={{ marginLeft: 8, backgroundColor: colors.primary, padding: 10, borderRadius: 8, opacity: (posting || !commentBody.trim()) ? 0.6 : 1 }}>
            <Text style={{ color: 'white', fontWeight: '600' }}>{posting ? '...' : 'Post'}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <Text style={{ fontSize: 18, fontWeight: '600', color: colors.charcoal, marginBottom: 8, marginTop: 12 }}>Comments</Text>
      <View style={{ maxHeight: 420 }}>
        {loading ? (
          <ActivityIndicator />
        ) : error ? (
          <Text style={{ color: colors.textMuted }}>{error}</Text>
        ) : (
          <FlatList
            data={comments}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => <CommentItem comment={item} onReply={handleReply} highlightId={replyTo || undefined} />}
            contentContainerStyle={{ paddingBottom: 16 }}
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
