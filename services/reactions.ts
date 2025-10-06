import { apiGet, apiRequest, apiDelete } from '@/services/api/client';

export interface ReactionSummary {
  total_reactions: number;
  user_reaction: string | null;
  reaction_counts: Record<string, number>;
}

export interface ReactionRequest {
  reaction: string;
}

// Blog Post Reactions
export async function setBlogPostReaction(postId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return apiRequest<ReactionSummary>(`/blog/posts/${postId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  });
}

export async function removeBlogPostReaction(postId: string, token: string): Promise<ReactionSummary> {
  return apiDelete<ReactionSummary>(`/blog/posts/${postId}/reactions`, token);
}

export async function getBlogPostReactions(postId: string, token: string): Promise<ReactionSummary> {
  return apiGet<ReactionSummary>(`/blog/posts/${postId}/reactions`, token);
}

// Forum Post Reactions
export async function setForumPostReaction(postId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return apiRequest<ReactionSummary>(`/forum/posts/${postId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  });
}

export async function removeForumPostReaction(postId: string, token: string): Promise<ReactionSummary> {
  return apiDelete<ReactionSummary>(`/forum/posts/${postId}/reactions`, token);
}

export async function getForumPostReactions(postId: string, token: string): Promise<ReactionSummary> {
  return apiGet<ReactionSummary>(`/forum/posts/${postId}/reactions`, token);
}

// Forum Comment Reactions
export async function setForumCommentReaction(commentId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return apiRequest<ReactionSummary>(`/forum/comments/${commentId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  });
}

export async function removeForumCommentReaction(commentId: string, token: string): Promise<ReactionSummary> {
  return apiDelete<ReactionSummary>(`/forum/comments/${commentId}/reactions`, token);
}

export async function getForumCommentReactions(commentId: string, token: string): Promise<ReactionSummary> {
  return apiGet<ReactionSummary>(`/forum/comments/${commentId}/reactions`, token);
}

// Blog Comment Reactions
export async function setBlogCommentReaction(commentId: string, reaction: string, token: string): Promise<ReactionSummary> {
  return apiRequest<ReactionSummary>(`/blog/comments/${commentId}/reactions`, {
    method: 'PUT',
    body: JSON.stringify({ reaction }),
    token,
  });
}

export async function removeBlogCommentReaction(commentId: string, token: string): Promise<ReactionSummary> {
  return apiDelete<ReactionSummary>(`/blog/comments/${commentId}/reactions`, token);
}

export async function getBlogCommentReactions(commentId: string, token: string): Promise<ReactionSummary> {
  return apiGet<ReactionSummary>(`/blog/comments/${commentId}/reactions`, token);
}