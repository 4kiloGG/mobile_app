import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useToast } from '@/components/primitives/Toast';
import { useAuth } from '@/contexts/AuthContext';
import { contentKeys } from '@/services/cache/keys-content';
import * as ReactionsService from '@/services/reactions';
import type { ReactionSummary } from '@/services/reactions';
import { errorMessage } from '@/utils/error-message';

// Blog comments are missing on purpose: the API has no reactions for them.
export type ReactionTarget = 'blog_post' | 'forum_post' | 'forum_comment' | 'recording_comment';

function reactionApi(type: ReactionTarget) {
  switch (type) {
    case 'blog_post':
      return {
        get: ReactionsService.getBlogPostReactions,
        set: ReactionsService.setBlogPostReaction,
        remove: ReactionsService.removeBlogPostReaction,
      };
    case 'forum_post':
      return {
        get: ReactionsService.getForumPostReactions,
        set: ReactionsService.setForumPostReaction,
        remove: ReactionsService.removeForumPostReaction,
      };
    case 'forum_comment':
      return {
        get: ReactionsService.getForumCommentReactions,
        set: ReactionsService.setForumCommentReaction,
        remove: ReactionsService.removeForumCommentReaction,
      };
    case 'recording_comment':
      return {
        get: ReactionsService.getRecordingCommentReactions,
        set: ReactionsService.setRecordingCommentReaction,
        remove: ReactionsService.removeRecordingCommentReaction,
      };
  }
}

/** The summary as the server will return it once the user's reaction is `next` (null: none). */
function withReaction(summary: ReactionSummary, next: string | null): ReactionSummary {
  const counts = { ...summary.reaction_counts };
  const previous = summary.user_reaction;
  if (previous) {
    counts[previous] = (counts[previous] ?? 1) - 1;
    if (counts[previous] <= 0) delete counts[previous];
  }
  if (next) counts[next] = (counts[next] ?? 0) + 1;
  return {
    user_reaction: next,
    reaction_counts: counts,
    total_reactions: summary.total_reactions - (previous ? 1 : 0) + (next ? 1 : 0),
  };
}

export function useReaction(type: ReactionTarget, id: string) {
  const { token } = useAuth();
  const { show } = useToast();
  const client = useQueryClient();
  const queryKey = contentKeys.reactions(type, id);
  const api = reactionApi(type);

  const { data: summary } = useQuery({
    queryKey,
    queryFn: () => api.get(id, token!),
    enabled: Boolean(token),
  });

  const mutation = useMutation({
    mutationFn: (next: string | null) => (next ? api.set(id, next, token!) : api.remove(id, token!)),
    onMutate: async next => {
      // A reload that is under way would overwrite the change below.
      await client.cancelQueries({ queryKey });
      const before = client.getQueryData<ReactionSummary>(queryKey);
      if (before) client.setQueryData(queryKey, withReaction(before, next));
      return { before };
    },
    onSuccess: saved => client.setQueryData(queryKey, saved),
    onError: (error, _next, context) => {
      if (context?.before) client.setQueryData(queryKey, context.before);
      show(errorMessage(error, 'Failed to save your reaction.'), 'error');
    },
  });

  const react = (reaction: string) => {
    if (!token || mutation.isPending) return;
    mutation.mutate(summary?.user_reaction === reaction ? null : reaction);
  };

  return { summary, react, saving: mutation.isPending };
}
