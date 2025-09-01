import { apiGet, apiPost } from './api/client';
import { myFamilyResponseSchema, MyFamilyResponse } from '../schemas/family';
import { studentsListResponseSchema, StudentsListResponse } from '../schemas/student';

// Key builder helpers (lightweight; future caching layer can use these)
const k = {
  myFamily: () => 'families:me',
  students: (q: string) => `students:list:${q}`,
};

// Fetch the current user's family (if assigned)
export async function getMyFamily(token: string) {
  const raw = await apiGet<MyFamilyResponse>('/families/me', token);
  // runtime validation (defensive) - swallow parsing errors gracefully
  try { return myFamilyResponseSchema.parse(raw); } catch { return raw; }
}

export async function listStudents(token: string, params: { search?: string; department?: string; academic_year?: string; limit?: number; cursor?: string } = {}) {
  const q: string[] = [];
  if (params.search) q.push(`search=${encodeURIComponent(params.search)}`);
  if (params.department) q.push(`department=${encodeURIComponent(params.department)}`);
  if (params.academic_year) q.push(`academic_year=${encodeURIComponent(params.academic_year)}`);
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const raw = await apiGet<StudentsListResponse>(`/students/${qs}`, token);
  try { return studentsListResponseSchema.parse(raw); } catch { return raw; }
}

// Placeholder leader candidates endpoints (D2)
export interface LeaderCandidatesPayload { mother_ids: string[]; father_ids: string[]; apostle_ids: string[]; }
export async function saveLeaderCandidates(token: string, payload: LeaderCandidatesPayload) {
  return apiPost('/families/leader_candidates', payload, token);
}
export async function getLeaderCandidates(token: string) {
  return apiGet('/families/leader_candidates', token);
}
