import { apiPost, apiRequest, apiDelete } from '../api/client';
import type { BlogPost } from '@/schemas/blog/post';

interface CreateBlogPayload {
  title: string;
  summary?: string | null;
  body_markdown: string;
  hero_image_path?: string | null;
  images?: { path: string; alt?: string | null; order?: number }[];
  tags?: string[];
  status?: 'draft' | 'published';
}

interface UpdateBlogPayload extends Partial<CreateBlogPayload> {}

export async function createBlogPost(payload: CreateBlogPayload, token: string): Promise<BlogPost> {
  return apiPost('/blog/posts', payload, token);
}

export async function updateBlogPost(id: string, payload: UpdateBlogPayload, token: string): Promise<BlogPost> {
  return apiRequest(`/blog/posts/${id}`, { method: 'PATCH', body: JSON.stringify(payload), token });
}

export async function deleteBlogPost(id: string, token: string): Promise<void> {
  await apiDelete(`/blog/posts/${id}`, token);
}
