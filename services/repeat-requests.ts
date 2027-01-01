import { apiGet, apiPost } from './api/client';
import {
  DecideRepeatRequestResponse,
  RepeatRequestItem,
  RepeatRequestStatus,
  decideRepeatRequestResponseSchema,
  repeatRequestItemSchema,
  repeatRequestListResponseSchema,
} from '@/schemas/repeat-requests';

export async function createRepeatRequest(
  token: string,
  reason?: string
): Promise<RepeatRequestItem> {
  const raw = await apiPost('/repeat-requests', { reason: reason?.trim() || null }, token);
  const parsed = repeatRequestItemSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed repeat request response');
  }
  return parsed.data;
}

export async function listMyRepeatRequests(token: string): Promise<RepeatRequestItem[]> {
  const raw = await apiGet('/repeat-requests/me', token);
  const parsed = repeatRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed repeat requests response');
  }
  return parsed.data.items;
}

export async function cancelRepeatRequest(
  token: string,
  requestId: string
): Promise<RepeatRequestItem> {
  const raw = await apiPost(`/repeat-requests/${requestId}/cancel`, {}, token);
  const parsed = repeatRequestItemSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed cancel repeat request response');
  }
  return parsed.data;
}

export async function listAdminRepeatRequests(
  token: string,
  status?: RepeatRequestStatus
): Promise<RepeatRequestItem[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const raw = await apiGet(`/admin/repeat-requests${qs}`, token);
  const parsed = repeatRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed admin repeat requests response');
  }
  return parsed.data.items;
}

export async function decideRepeatRequest(
  token: string,
  requestId: string,
  payload: { decision: 'approve' | 'reject'; note?: string; joined_on?: string }
): Promise<DecideRepeatRequestResponse> {
  const raw = await apiPost(`/admin/repeat-requests/${requestId}/decide`, payload, token);
  const parsed = decideRepeatRequestResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed decide repeat request response');
  }
  return parsed.data;
}
