import { apiGet, apiPost } from './api/client';
import { allocationPreviewResponseSchema, AllocationPreviewResponse, allocationCommitResponseSchema, AllocationCommitResponse } from '../schemas/family';
import { apiMyFamilyResponseSchema, ApiMyFamilyResponse, apiFamiliesListResponseSchema, ApiFamiliesListResponse, apiFamilyResponseSchema, ApiFamilyResponse, apiFamilyMembersResponseSchema, ApiFamilyMembersResponse } from '../schemas/family';
import { studentsListResponseSchema, StudentsListResponse } from '../schemas/student';
import {
  createLeaveRequestResponseSchema,
  leaveRequestsListResponseSchema,
  leaderApproveLeaveRequestRequestSchema,
  leaderApproveLeaveRequestResponseSchema,
  adminDecideLeaveRequestRequestSchema,
  adminDecideLeaveRequestResponseSchema,
} from '../schemas/leave';

// Key builder helpers (lightweight; future caching layer can use these)
const k = {
  myFamily: () => 'families:me',
  families: () => 'families:list',
  family: (id: string) => `families:${id}`,
  familyMembers: (id: string) => `families:${id}:members`,
  students: (q: string) => `students:list:${q}`,
};

// Fetch the current user's family (if assigned)
export async function getMyFamily(token: string) {
  const raw = await apiGet<ApiMyFamilyResponse>('/families/me', token);
  try { return apiMyFamilyResponseSchema.parse(raw); } catch { return raw; }
}

export async function listFamilies(token: string) {
  const raw = await apiGet<ApiFamiliesListResponse>('/families/', token);
  try { return apiFamiliesListResponseSchema.parse(raw); } catch { return raw; }
}

export async function getFamily(token: string, familyId: string) {
  const raw = await apiGet<ApiFamilyResponse>(`/families/${encodeURIComponent(familyId)}`, token);
  try { return apiFamilyResponseSchema.parse(raw); } catch { return raw; }
}

export async function getFamilyMembers(token: string, familyId: string) {
  const raw = await apiGet<ApiFamilyMembersResponse>(`/families/${encodeURIComponent(familyId)}/members`, token);
  try { return apiFamilyMembersResponseSchema.parse(raw); } catch { return raw; }
}

export async function listStudents(
  token: string,
  params: {
    search?: string;
    department?: string;
    academic_year?: string;
    batch_year?: number;
    account_status?: string;
    role?: string;
    unassigned_only?: boolean;
    limit?: number;
    cursor?: string;
  } = {}
) {
  const q: string[] = [];
  if (params.search) q.push(`search=${encodeURIComponent(params.search)}`);
  if (params.department) q.push(`department=${encodeURIComponent(params.department)}`);
  if (params.academic_year) q.push(`academic_year=${encodeURIComponent(params.academic_year)}`);
  if (params.batch_year != null) q.push(`batch_year=${encodeURIComponent(String(params.batch_year))}`);
  if (params.account_status) q.push(`account_status=${encodeURIComponent(params.account_status)}`);
  if (params.role) q.push(`role=${encodeURIComponent(params.role)}`);
  if (params.unassigned_only) q.push('unassigned_only=true');
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const raw = await apiGet<StudentsListResponse>(`/students/${qs}`, token);
  try { return studentsListResponseSchema.parse(raw); } catch { return raw; }
}

export async function listAllStudents(
  token: string,
  params: Omit<NonNullable<Parameters<typeof listStudents>[1]>, 'cursor' | 'limit'> & { pageSize?: number } = {}
): Promise<StudentsListResponse['items']> {
  const { pageSize = 200, ...rest } = params;
  const items: StudentsListResponse['items'] = [];
  const seenCursors = new Set<string>();
  let cursor: string | undefined;
  do {
    if (cursor) {
      if (seenCursors.has(cursor)) break;
      seenCursors.add(cursor);
    }
    const page = await listStudents(token, { ...rest, limit: pageSize, cursor });
    items.push(...(page?.items ?? []));
    cursor = page?.next_cursor || undefined;
  } while (cursor);
  return items;
}

export async function listAllUnassignedStudents(token: string, search?: string) {
  return listAllStudents(token, { unassigned_only: true, search, pageSize: 100 });
}

// Placeholder leader candidates endpoints (D2)
export interface LeaderCandidatesPayload { mother_ids: string[]; father_ids: string[]; apostle_ids: string[]; }
export async function saveLeaderCandidates(token: string, payload: LeaderCandidatesPayload) {
  return apiPost('/families/leader_candidates', payload, token);
}
export async function getLeaderCandidates(token: string) {
  return apiGet('/families/leader_candidates', token);
}

// Allocation (Phase 3)
export interface AllocationPreviewRequest {
  freshmen_ids: string[];
  mother_ids: string[];
  father_ids: string[];
  apostle_ids?: string[];
  allow_new_families?: boolean;
  seed?: string;
  replace_apostles?: boolean;
}

export async function previewAllocation(token: string, payload: AllocationPreviewRequest) {
  const raw = await apiPost<AllocationPreviewResponse>('/families/allocation/preview', payload, token);
  try { return allocationPreviewResponseSchema.parse(raw); } catch { return raw; }
}

export interface AllocationCommitRequest extends AllocationPreviewRequest { accepted_preview_hash: string; }
export async function commitAllocation(token: string, payload: AllocationCommitRequest) {
  const raw = await apiPost<AllocationCommitResponse>('/families/allocation/commit', payload, token);
  try { return allocationCommitResponseSchema.parse(raw); } catch { return raw; }
}


// Auto-shuffle endpoints
export async function autoShufflePreview(token: string, seed?: string) {
  return apiPost('/families/auto-shuffle/preview', seed ? { seed } : {}, token);
}

export async function autoShuffleCommit(token: string, payload: { accepted_preview_hash: string; notes?: string; seed?: string }) {
  return apiPost('/families/auto-shuffle/commit', payload, token);
}

// Apostles list (for filters)
export async function listApostles(token: string) {
  return apiGet<{ items: { id: string; label: string; student_id?: string | null }[] }>('/families/apostles', token);
}

// Leave Requests
export async function createLeaveRequest(token: string, payload: { description?: string }) {
  const raw = await apiPost('/families/leave_requests', payload, token);
  try { return createLeaveRequestResponseSchema.parse(raw); } catch { return raw; }
}

export async function listLeaveRequests(token: string) {
  const raw = await apiGet('/families/leave_requests', token);
  try { return leaveRequestsListResponseSchema.parse(raw); } catch { return raw; }
}

export async function cancelLeaveRequest(token: string, requestId: string) {
  const raw = await apiPost(`/families/leave_requests/${encodeURIComponent(requestId)}/cancel`, {}, token);
  try { return leaveRequestsListResponseSchema.parse(raw); } catch { return raw; }
}

export async function leaderDecideLeaveRequest(token: string, requestId: string, payload: { approve: boolean }) {
  const raw = await apiPost(`/families/leave_requests/${encodeURIComponent(requestId)}/leader_decide`, leaderApproveLeaveRequestRequestSchema.parse(payload), token);
  try { return leaderApproveLeaveRequestResponseSchema.parse(raw); } catch { return raw; }
}

export async function adminDecideLeaveRequest(token: string, requestId: string, payload: { father_approved?: boolean; mother_approved?: boolean; admin_approved?: boolean }) {
  const raw = await apiPost(`/families/leave_requests/${encodeURIComponent(requestId)}/admin_decide`, adminDecideLeaveRequestRequestSchema.parse(payload), token);
  try { return adminDecideLeaveRequestResponseSchema.parse(raw); } catch { return raw; }
}
