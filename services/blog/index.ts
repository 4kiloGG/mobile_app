import { apiGet } from '../api/client';
import { blogPostSchema, BlogPost, BlogListResponse } from '@/schemas/blog/post';
import { z } from 'zod';

const listResponseSchema = z.object({ items: z.array(blogPostSchema), next_cursor: z.string().nullable().optional() });

export async function fetchBlogPosts(params: { limit?: number; cursor?: string | null } = {}): Promise<BlogListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const data = await apiGet(`/blog/posts${qs}`);
  const parsed = listResponseSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_blog_list_response');
  return { items: parsed.data.items, next_cursor: parsed.data.next_cursor ?? null };
}

export async function fetchBlogPost(slug: string): Promise<BlogPost> {
  const data = await apiGet(`/blog/posts/${slug}`);
  const parsed = blogPostSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_blog_post');
  return parsed.data;
}
