import { apiGet } from '../api/client';
import { forumPostSchema, forumCommentSchema, ForumPost, ForumComment, ForumPostListResponse, ForumCommentListResponse } from '@/schemas/forum/post';
import { z } from 'zod';

const postListSchema = z.object({ items: z.array(forumPostSchema), next_cursor: z.string().nullable().optional() });
const commentListSchema = z.object({ items: z.array(forumCommentSchema), next_cursor: z.string().nullable().optional() });

export async function fetchForumPosts(
  params: { limit?: number; cursor?: string | null; category?: string | null } = {},
  token?: string
): Promise<ForumPostListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  if (params.category) q.push(`category=${encodeURIComponent(params.category)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const data = await apiGet(`/forum/posts${qs}`, token);
  const parsed = postListSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_forum_post_list');
  return { items: parsed.data.items, next_cursor: parsed.data.next_cursor ?? null };
}

export async function fetchForumPost(id: string, token?: string): Promise<ForumPost> {
  const data = await apiGet(`/forum/posts/${id}`, token);
  const parsed = forumPostSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_forum_post');
  return parsed.data;
}

export async function fetchForumComments(
  postId: string,
  params: { limit?: number; cursor?: string | null } = {},
  token?: string
): Promise<ForumCommentListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const data = await apiGet(`/forum/posts/${postId}/comments${qs}`, token);
  const parsed = commentListSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_forum_comment_list');
  return { items: parsed.data.items, next_cursor: parsed.data.next_cursor ?? null };
}
