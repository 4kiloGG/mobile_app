import { apiGet } from '../api/client';
import { blogPostSchema, BlogPost, BlogListResponse } from '@/schemas/blog/post';
import { z } from 'zod';

const listResponseSchema = z.object({ items: z.array(blogPostSchema), next_cursor: z.string().nullable().optional() });

export async function fetchBlogPosts(
  params: { limit?: number; cursor?: string | null; includeDrafts?: boolean } = {},
  token?: string | null
): Promise<BlogListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  if (params.includeDrafts) q.push('include_drafts=true');
  const qs = q.length ? `?${q.join('&')}` : '';
  const data = await apiGet(`/blog/posts${qs}`, token ?? undefined);
  const parsed = listResponseSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_blog_list_response');
  return { items: parsed.data.items, next_cursor: parsed.data.next_cursor ?? null };
}

/** Admins can open drafts too, but only when the token is sent. */
export async function fetchBlogPost(slug: string, token?: string): Promise<BlogPost> {
  const data = await apiGet(`/blog/posts/${slug}`, token);
  const parsed = blogPostSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_blog_post');
  return parsed.data;
}

export async function fetchBlogPostById(id: string, token: string): Promise<BlogPost> {
  const data = await apiGet(`/blog/posts/by-id/${id}`, token);
  const parsed = blogPostSchema.safeParse(data);
  if (!parsed.success) throw new Error('invalid_blog_post');
  return parsed.data;
}
