import { apiGet, apiPost } from './api/client';
import {
  FamilyChangeRequestItem,
  FamilyChangeRequestStatus,
  familyChangeRequestItemSchema,
  familyChangeRequestListResponseSchema,
} from '@/schemas/family-change-requests';

export async function createFamilyChangeRequest(
  token: string,
  reason: string
): Promise<FamilyChangeRequestItem> {
  const raw = await apiPost('/families/change-requests', { reason: reason.trim() }, token);
  const parsed = familyChangeRequestItemSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed family change request response');
  return parsed.data;
}

export async function listMyFamilyChangeRequests(
  token: string
): Promise<FamilyChangeRequestItem[]> {
  const raw = await apiGet('/families/change-requests/me', token);
  const parsed = familyChangeRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed family change requests response');
  return parsed.data.items;
}

export async function cancelFamilyChangeRequest(
  token: string,
  requestId: string
): Promise<FamilyChangeRequestItem> {
  const raw = await apiPost(`/families/change-requests/${encodeURIComponent(requestId)}/cancel`, {}, token);
  const parsed = familyChangeRequestItemSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed cancel family change request response');
  return parsed.data;
}

export async function listAdminFamilyChangeRequests(
  token: string,
  status?: FamilyChangeRequestStatus
): Promise<FamilyChangeRequestItem[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const raw = await apiGet(`/families/change-requests${qs}`, token);
  const parsed = familyChangeRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed admin family change requests response');
  return parsed.data.items;
}

export async function decideFamilyChangeRequest(
  token: string,
  requestId: string,
  payload: { decision: 'approve' | 'reject'; assigned_family_id?: string; note?: string }
): Promise<FamilyChangeRequestItem> {
  const raw = await apiPost(
    `/families/change-requests/${encodeURIComponent(requestId)}/decide`,
    payload,
    token
  );
  const parsed = familyChangeRequestItemSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed decide family change request response');
  return parsed.data;
}
