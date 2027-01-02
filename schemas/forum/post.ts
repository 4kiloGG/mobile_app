import { z } from 'zod';

export const forumImageItemSchema = z.object({
  path: z.string().min(1),
  alt: z.string().max(140).optional().nullable(),
  order: z.number().int().nonnegative().default(0)
});

export const forumPostSchema = z.object({
  id: z.string(),
  title: z.string(),
  body_markdown: z.string(),
  category: z.string(),
  images: z.array(forumImageItemSchema).default([]),
  tags: z.array(z.string()).default([]),
  author_user_id: z.string(),
  author_name: z.string().nullish(),
  locked: z.boolean().default(false),
  comment_count: z.number().int().nonnegative().default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export const forumCommentSchema = z.object({
  id: z.string(),
  post_id: z.string(),
  parent_comment_id: z.string().nullable().optional(),
  depth: z.number().int(),
  body_markdown: z.string(),
  author_user_id: z.string(),
  author_name: z.string().nullish(),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime()
});

export type ForumPost = z.infer<typeof forumPostSchema>;
export type ForumComment = z.infer<typeof forumCommentSchema>;

export interface ForumPostListResponse { items: ForumPost[]; next_cursor?: string | null }
export interface ForumCommentListResponse { items: ForumComment[]; next_cursor?: string | null }
