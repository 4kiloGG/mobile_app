import React, { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import { ReactionButton } from '@/components/primitives/ReactionButton';
import { useToast } from '@/components/primitives/Toast';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAddRecordingComment, useRecordingComments } from '@/hooks/useRecordings';
import type { RecordingComment } from '@/schemas/courses';
import { errorMessage } from '@/utils/error-message';

export default function RecordingCommentsSection({ recordingId }: { recordingId: string }) {
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const list = useRecordingComments(recordingId);
  const { add, adding } = useAddRecordingComment(recordingId);
  const [body, setBody] = useState('');
  const [replyTo, setReplyTo] = useState<RecordingComment | null>(null);

  const handlePost = async () => {
    const text = body.trim();
    if (!text || adding) return;
    try {
      await add({ body: text, parentId: replyTo?.id });
      setBody('');
      setReplyTo(null);
    } catch (e) {
      show(errorMessage(e, 'Failed to post the comment'), 'error');
    }
  };

  return (
    <View style={{ gap: 12, paddingTop: 12, borderTopWidth: 1, borderColor: colors.borderSubtle }}>
      <Typography variant="headingSm">Comments</Typography>
      {replyTo ? (
        <View style={{ padding: 8, borderRadius: 8, backgroundColor: colors.surface }}>
          <Typography variant="bodySmMuted">{`Replying to: ${replyTo.body}`}</Typography>
          <LinkButton title="Cancel reply" onPress={() => setReplyTo(null)} />
        </View>
      ) : null}
      <TextInput
        value={body}
        onChangeText={setBody}
        placeholder={replyTo ? 'Reply…' : 'Add a comment…'}
        placeholderTextColor={colors.textMuted}
        multiline
        style={{ borderColor: colors.borderSubtle, borderWidth: 1, borderRadius: 8, padding: 10, color: colors.charcoal }}
      />
      <Button title={adding ? 'Posting…' : 'Post'} disabled={adding || !body.trim()} onPress={() => void handlePost()} />

      {list.loading ? <ActivityIndicator /> : null}
      {list.isEmpty ? <Typography variant="bodySmMuted">No comments yet.</Typography> : null}
      {list.items.map(comment => (
        <Comment key={comment.id} recordingId={recordingId} comment={comment} onReply={setReplyTo} />
      ))}
      <ListEnd list={list} moreTitle="Load more comments" />
    </View>
  );
}

function Comment({ recordingId, comment, onReply }: {
  recordingId: string;
  comment: RecordingComment;
  onReply: (comment: RecordingComment) => void;
}) {
  const { colors } = useThemeTokens();
  const [expanded, setExpanded] = useState(false);
  const replies = useRecordingComments(recordingId, { parentId: comment.id, enabled: expanded });
  const count = comment.reply_count;

  return (
    <View style={{ padding: 12, borderRadius: 8, backgroundColor: colors.surface, gap: 4 }}>
      {comment.author_name ? (
        <Typography variant="bodySm" style={{ fontWeight: '600' }}>{comment.author_name}</Typography>
      ) : null}
      <Typography variant="bodySm">{comment.body}</Typography>
      <Typography variant="bodySmMuted">{new Date(comment.created_at).toLocaleString()}</Typography>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <ReactionButton itemType="recording_comment" itemId={comment.id} size="sm" />
        <LinkButton title="Reply" onPress={() => onReply(comment)} />
        {count > 0 ? (
          <LinkButton
            title={expanded ? 'Hide replies' : `View ${count} ${count === 1 ? 'reply' : 'replies'}`}
            onPress={() => setExpanded(!expanded)}
          />
        ) : null}
      </View>
      {expanded ? (
        <>
          {replies.loading ? <ActivityIndicator size="small" /> : null}
          {replies.items.map(reply => (
            <Comment key={reply.id} recordingId={recordingId} comment={reply} onReply={onReply} />
          ))}
          <ListEnd list={replies} moreTitle="Load more replies" />
        </>
      ) : null}
    </View>
  );
}

function ListEnd({ list, moreTitle }: { list: ReturnType<typeof useRecordingComments>; moreTitle: string }) {
  if (list.loadingMore) return <ActivityIndicator size="small" />;
  if (list.error) {
    return (
      <LoadError
        message={list.error.message}
        onRetry={() => void (list.items.length ? list.loadMore() : list.refresh())}
      />
    );
  }
  return list.hasMore ? <LinkButton title={moreTitle} onPress={() => void list.loadMore()} /> : null;
}

function LinkButton({ title, onPress }: { title: string; onPress: () => void }) {
  const { colors } = useThemeTokens();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ minHeight: 44, justifyContent: 'center' }}>
      <Typography variant="bodySm" style={{ color: colors.primary }}>{title}</Typography>
    </Pressable>
  );
}
