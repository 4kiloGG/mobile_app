import { apiPost, apiRequest, apiDelete } from '../api/client';
import type { ForumPost, ForumComment } from '@/schemas/forum/post';

interface CreateForumPostPayload {
  title: string;
  body_markdown: string;
  category?: string;
  images?: { path: string; alt?: string | null; order?: number }[];
  tags?: string[];
}

export async function createForumPost(payload: CreateForumPostPayload, token: string): Promise<ForumPost> {
  return apiPost('/forum/posts', payload, token);
}

export async function updateForumPost(id: string, payload: Partial<CreateForumPostPayload> & { locked?: boolean }, token: string): Promise<ForumPost> {
  return apiRequest(`/forum/posts/${id}`, { method: 'PATCH', body: JSON.stringify(payload), token });
}

export async function deleteForumPost(id: string, token: string): Promise<void> {
  await apiDelete(`/forum/posts/${id}`, token);
}

export async function createForumComment(postId: string, payload: { post_id: string; parent_comment_id?: string | null; body_markdown: string }, token: string): Promise<ForumComment> {
  return apiPost(`/forum/posts/${postId}/comments`, payload, token);
}

export async function updateForumComment(id: string, payload: { body_markdown: string }, token: string): Promise<ForumComment> {
  return apiRequest(`/forum/comments/${id}`, { method: 'PATCH', body: JSON.stringify(payload), token });
}

export async function deleteForumComment(id: string, token: string): Promise<void> {
  await apiDelete(`/forum/comments/${id}`, token);
}
