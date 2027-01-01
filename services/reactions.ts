import { z } from 'zod';
import { apiGet, apiRequest, apiDelete } from '@/services/api/client';

export interface ReactionSummary {
  total_reactions: number;
  user_reaction: string | null;
  reaction_counts: Record<string, number>;
}

const responseSchema = z.object({
  counts: z.record(z.string(), z.number()),
  my_reaction: z.string().nullable(),
});

async function toSummary(response: Promise<unknown>): Promise<ReactionSummary> {
  const parsed = responseSchema.safeParse(await response);
  if (!parsed.success) throw new Error('invalid_reaction_summary');
  const { counts, my_reaction } = parsed.data;
  return {
    reaction_counts: counts,
    user_reaction: my_reaction,
    total_reactions: Object.values(counts).reduce((sum, count) => sum + count, 0),
  };
}

// Blog Post Reactions
export async function setBlogPostReaction(postId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiRequest(`/blog/posts/${postId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  }));
}

export async function removeBlogPostReaction(postId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiDelete(`/blog/posts/${postId}/reactions`, token));
}

export async function getBlogPostReactions(postId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiGet(`/blog/posts/${postId}/reactions`, token));
}

// Forum Post Reactions
export async function setForumPostReaction(postId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiRequest(`/forum/posts/${postId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  }));
}

export async function removeForumPostReaction(postId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiDelete(`/forum/posts/${postId}/reactions`, token));
}

export async function getForumPostReactions(postId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiGet(`/forum/posts/${postId}/reactions`, token));
}

// Forum Comment Reactions
export async function setForumCommentReaction(commentId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiRequest(`/forum/comments/${commentId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  }));
}

export async function removeForumCommentReaction(commentId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiDelete(`/forum/comments/${commentId}/reactions`, token));
}

export async function getForumCommentReactions(commentId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiGet(`/forum/comments/${commentId}/reactions`, token));
}

// Recording Comment Reactions
export async function setRecordingCommentReaction(commentId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiRequest(`/courses/recordings/comments/${encodeURIComponent(commentId)}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  }));
}

export async function removeRecordingCommentReaction(commentId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiDelete(`/courses/recordings/comments/${encodeURIComponent(commentId)}/reactions`, token));
}

export async function getRecordingCommentReactions(commentId: string, token: string): Promise<ReactionSummary> {
  return toSummary(apiGet(`/courses/recordings/comments/${encodeURIComponent(commentId)}/reactions`, token));
}
