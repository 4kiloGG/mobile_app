import { z } from 'zod';

export const blogImageItemSchema = z.object({
  path: z.string().min(1),
  alt: z.string().max(140).optional().nullable(),
  order: z.number().int().nonnegative().default(0)
});

export const blogPostSchema = z.object({
  id: z.string(),
  slug: z.string(),
  title: z.string(),
  summary: z.string().nullable().optional(),
  body_markdown: z.string(),
  hero_image_path: z.string().nullable().optional(),
  hero_image_url: z.string().nullable().optional(),
  images: z.array(blogImageItemSchema).default([]),
  tags: z.array(z.string()).default([]),
  author_user_id: z.string(),
  status: z.enum(['draft','published']),
  published_at: z.string().datetime().nullable().optional(),
  comment_count: z.number().int().nonnegative().default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export type BlogPost = z.infer<typeof blogPostSchema>;

export interface BlogListResponse { items: BlogPost[]; next_cursor?: string | null }
