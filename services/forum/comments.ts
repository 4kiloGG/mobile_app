import { apiGet, apiPost, apiRequest, apiDelete } from '@/services/api/client';

export interface ForumComment {
  id: string;
  post_id: string;
  parent_id?: string | null;
  depth: number;
  author_user_id: string;
  body_markdown: string;
  created_at: string;
  updated_at: string;
  reply_count: number;
  author_name?: string | null;
}

export interface ForumCommentListResponse {
  comments: ForumComment[];
  next_cursor: string | null;
  has_more: boolean;
}

export interface ForumCommentCreate {
  post_id: string;
  body_markdown: string;
  parent_id?: string;
}

export interface ForumCommentUpdate {
  body_markdown?: string;
}

// List forum comments
export async function listForumComments(
  postId: string,
  params: {
    parent_id?: string | null;
    cursor?: string | null;
    limit?: number;
  } = {},
  token?: string
): Promise<ForumCommentListResponse> {
  const searchParams = new URLSearchParams();
  if (params.parent_id) searchParams.append('parent_id', params.parent_id);
  if (params.cursor) searchParams.append('cursor', params.cursor);
  if (params.limit) searchParams.append('limit', params.limit.toString());
  
  const queryString = searchParams.toString();
  const url = `/forum/posts/${postId}/comments${queryString ? `?${queryString}` : ''}`;
  
  return apiGet<ForumCommentListResponse>(url, token);
}

// Create forum comment
export async function createForumComment(
  postId: string,
  payload: { body_markdown: string; parent_id?: string },
  token: string
): Promise<ForumComment> {
  const commentPayload: ForumCommentCreate = {
    post_id: postId,
    body_markdown: payload.body_markdown,
    parent_id: payload.parent_id,
  };
  return apiPost<ForumComment>(`/forum/posts/${postId}/comments`, commentPayload, token);
}

// Update forum comment
export async function updateForumComment(
  commentId: string,
  payload: ForumCommentUpdate,
  token: string
): Promise<ForumComment> {
  return apiRequest<ForumComment>(`/forum/comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
}

// Delete forum comment
export async function deleteForumComment(commentId: string, token: string): Promise<void> {
  await apiDelete(`/forum/comments/${commentId}`, token);
}