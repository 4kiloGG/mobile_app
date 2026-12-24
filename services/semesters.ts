import { apiGet, apiPost, apiPut } from './api/client';
import {
  AutoCompleteRunsResponse,
  Semester,
  autoCompleteRunsResponseSchema,
  semesterListResponseSchema,
  semesterSchema,
} from '@/schemas/semesters';

export async function listSemesters(token: string, ecYear?: number): Promise<Semester[]> {
  const qs = ecYear != null ? `?ec_year=${encodeURIComponent(String(ecYear))}` : '';
  const raw = await apiGet(`/semesters${qs}`, token);
  const parsed = semesterListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed semesters response');
  return parsed.data.items;
}

export async function upsertSemester(
  token: string,
  ecYear: number,
  semesterNumber: 1 | 2,
  payload: { starts_on: string; ends_on: string; name?: string }
): Promise<Semester> {
  const raw = await apiPut(`/admin/semesters/${ecYear}/${semesterNumber}`, payload, token);
  const parsed = semesterSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed semester response');
  return parsed.data;
}

export async function autoCompleteExpiredRuns(token: string): Promise<AutoCompleteRunsResponse> {
  const raw = await apiPost('/admin/course-runs/auto-complete', {}, token);
  const parsed = autoCompleteRunsResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed auto-complete response');
  return parsed.data;
}
