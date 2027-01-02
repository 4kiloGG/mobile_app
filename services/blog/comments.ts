import { apiGet, apiPost, apiRequest, apiDelete } from '@/services/api/client';

export interface BlogComment {
  id: string;
  post_id: string;
  parent_id?: string | null;
  author_user_id: string;
  body_markdown: string;
  created_at: string;
  updated_at: string;
  reply_count: number;
  author_name?: string | null;
}

export interface BlogCommentsListResponse {
  comments: BlogComment[];
  next_cursor: string | null;
  has_more: boolean;
}

export interface CreateBlogCommentRequest {
  body_markdown: string;
  parent_id?: string | null;
}

export interface UpdateBlogCommentRequest {
  body_markdown?: string;
}

// List blog comments
export async function listBlogComments(
  postId: string,
  params: {
    parent_id?: string | null;
    cursor?: string | null;
    limit?: number;
  } = {},
  token?: string
): Promise<BlogCommentsListResponse> {
  const searchParams = new URLSearchParams();
  if (params.parent_id) searchParams.append('parent_id', params.parent_id);
  if (params.cursor) searchParams.append('cursor', params.cursor);
  if (params.limit) searchParams.append('limit', params.limit.toString());
  
  const queryString = searchParams.toString();
  const url = `/blog/posts/${postId}/comments${queryString ? `?${queryString}` : ''}`;
  
  return apiGet<BlogCommentsListResponse>(url, token);
}

// Create blog comment
export async function createBlogComment(
  postId: string,
  payload: CreateBlogCommentRequest,
  token: string
): Promise<BlogComment> {
  return apiPost<BlogComment>(`/blog/posts/${postId}/comments`, payload, token);
}

// Update blog comment
export async function updateBlogComment(
  commentId: string,
  payload: UpdateBlogCommentRequest,
  token: string
): Promise<BlogComment> {
  return apiRequest<BlogComment>(`/blog/comments/${commentId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
}

// Delete blog comment
export async function deleteBlogComment(commentId: string, token: string): Promise<void> {
  await apiDelete(`/blog/comments/${commentId}`, token);
}