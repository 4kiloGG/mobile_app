import { apiGet, apiPost } from './api/client';
import { z } from 'zod';

// Schemas for admin endpoints
export const pendingUserSchema = z.object({
  id: z.string(), // Backend returns UUID string, not number
  user_id: z.string(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string(),
  phone: z.string().nullable(), // Backend can return null
  department: z.string().nullable(), // Backend can return null
  academic_year: z.string().nullable(), // Backend can return null
  created_at: z.string(),
});

export type PendingUser = z.infer<typeof pendingUserSchema>;

export const approvalResponseSchema = z.object({
  message: z.string(),
});

export type ApprovalResponse = z.infer<typeof approvalResponseSchema>;

// Admin service functions
export async function getPendingUsers(token: string): Promise<PendingUser[]> {
  const raw = await apiGet('/admin/users/pending', token);
  const parsed = z.array(pendingUserSchema).safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed pending users response');
  }
  return parsed.data;
}

export async function approveUser(userId: string, token: string): Promise<ApprovalResponse> {
  const raw = await apiPost(`/admin/users/${userId}/approve`, {}, token);
  const parsed = approvalResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed approval response');
  }
  return parsed.data;
}

export async function rejectUser(userId: string, reason: string, token: string): Promise<ApprovalResponse> {
  const raw = await apiPost(`/admin/users/${userId}/reject`, { reason }, token);
  const parsed = approvalResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed rejection response');
  }
  return parsed.data;
}