import { apiGet, apiPost, apiRequest } from './api/client';
import { z } from 'zod';
import { BatchHistoryEntry, batchHistoryEntrySchema } from '../schemas/profile';
import { AccountRole, adminAccountSchema, AdminAccount } from '../schemas/admin-account';
import { adminStatsSchema, AdminStats } from '../schemas/admin-stats';
import { AdminStudentCreatePayload, adminStudentCreateResponseSchema } from '../schemas/admin-student';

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
  batch_year: z.number().int().nullable().optional(),
  joined_on: z.string().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  created_at: z.string(),
});

export type PendingUser = z.infer<typeof pendingUserSchema>;

export const approvalResponseSchema = z.object({
  message: z.string(),
  member_id: z.string().nullable().optional(),
});

export type ApprovalResponse = z.infer<typeof approvalResponseSchema>;

export const studentBatchResponseSchema = z.object({
  student_id: z.string(),
  batch_year: z.number().int(),
  joined_on: z.string().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
});

export type StudentBatchResponse = z.infer<typeof studentBatchResponseSchema>;

const batchHistoryListSchema = z.object({
  items: z.array(batchHistoryEntrySchema),
});

// Admin service functions
export async function getAdminStats(token: string): Promise<AdminStats> {
  const raw = await apiGet('/admin/stats', token);
  const parsed = adminStatsSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed admin stats response');
  }
  return parsed.data;
}

export async function createAdminStudent(payload: AdminStudentCreatePayload, token: string) {
  const body = Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined && value !== ''));
  const raw = await apiPost('/admin/students', body, token);
  const parsed = adminStudentCreateResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed student creation response');
  return parsed.data;
}

function parseAccount(raw: unknown): AdminAccount {
  const parsed = adminAccountSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed account response');
  return parsed.data;
}

/** A person's role, account status and the log of changes to them. */
export async function getAccount(studentId: string, token: string): Promise<AdminAccount> {
  return parseAccount(await apiGet(`/admin/students/${studentId}/account`, token));
}

export async function changeRole(studentId: string, role: AccountRole, reason: string, token: string): Promise<AdminAccount> {
  return parseAccount(await apiRequest(`/admin/students/${studentId}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role, reason: reason || undefined }),
    token,
  }));
}

export async function setAccountEnabled(studentId: string, enabled: boolean, reason: string, token: string): Promise<AdminAccount> {
  const path = `/admin/students/${studentId}/${enabled ? 'enable' : 'disable'}`;
  return parseAccount(await apiPost(path, { reason: reason || undefined }, token));
}

export async function getPendingUsers(token: string): Promise<PendingUser[]> {
  const raw = await apiGet('/admin/users/pending', token);
  const parsed = z.array(pendingUserSchema).safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed pending users response');
  }
  return parsed.data;
}

export async function approveUser(
  userId: string,
  token: string,
  payload?: { batch_year?: number; joined_on?: string }
): Promise<ApprovalResponse> {
  const raw = await apiPost(`/admin/users/${userId}/approve`, payload ?? {}, token);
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

export async function updateStudentBatch(
  studentId: string,
  payload: { batch_year: number; joined_on?: string; note?: string },
  token: string
): Promise<StudentBatchResponse> {
  const raw = await apiRequest(`/admin/students/${studentId}/batch`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
  const parsed = studentBatchResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed student batch response');
  }
  return parsed.data;
}

export async function getStudentBatchHistory(
  studentId: string,
  token: string
): Promise<BatchHistoryEntry[]> {
  const raw = await apiGet(`/admin/students/${studentId}/batch-history`, token);
  const parsed = batchHistoryListSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed student batch history response');
  }
  return parsed.data.items;
}
