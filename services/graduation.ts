import { apiGet, apiPost, apiRequest } from './api/client';
import {
  GraduationEligibleResponse,
  GraduationRunResponse,
  GraduationSettings,
  StudentGraduationResponse,
  YearlyWrapResponse,
  graduationEligibleResponseSchema,
  graduationRunResponseSchema,
  graduationSettingsSchema,
  studentGraduationResponseSchema,
  yearlyWrapResponseSchema,
} from '@/schemas/graduation';

export async function getGraduationSettings(token: string): Promise<GraduationSettings> {
  const raw = await apiGet('/admin/graduation/settings', token);
  const parsed = graduationSettingsSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed graduation settings response');
  return parsed.data;
}

export async function updateGraduationSettings(
  token: string,
  programLengthYears: number
): Promise<GraduationSettings> {
  const raw = await apiRequest('/admin/graduation/settings', {
    method: 'PATCH',
    body: JSON.stringify({ program_length_years: programLengthYears }),
    token,
  });
  const parsed = graduationSettingsSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed graduation settings response');
  return parsed.data;
}

export async function listEligibleForGraduation(
  token: string,
  params: { ec_year?: number; batch_year?: number } = {}
): Promise<GraduationEligibleResponse> {
  const q: string[] = [];
  if (params.ec_year != null) q.push(`ec_year=${encodeURIComponent(String(params.ec_year))}`);
  if (params.batch_year != null) q.push(`batch_year=${encodeURIComponent(String(params.batch_year))}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const raw = await apiGet(`/admin/graduation/eligible${qs}`, token);
  const parsed = graduationEligibleResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed eligible graduation response');
  return parsed.data;
}

export async function runGraduation(
  token: string,
  body: { ec_year?: number; batch_year?: number; student_ids?: string[] }
): Promise<GraduationRunResponse> {
  const raw = await apiPost('/admin/graduation/run', body, token);
  const parsed = graduationRunResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed graduation run response');
  return parsed.data;
}

export async function graduateStudent(
  token: string,
  studentId: string,
  ecYear?: number
): Promise<StudentGraduationResponse> {
  const qs = ecYear != null ? `?ec_year=${encodeURIComponent(String(ecYear))}` : '';
  const raw = await apiPost(`/admin/students/${encodeURIComponent(studentId)}/graduate${qs}`, {}, token);
  const parsed = studentGraduationResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed student graduation response');
  return parsed.data;
}

export async function reinstateStudent(
  token: string,
  studentId: string
): Promise<StudentGraduationResponse> {
  const raw = await apiPost(`/admin/students/${encodeURIComponent(studentId)}/reinstate`, {}, token);
  const parsed = studentGraduationResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed student reinstate response');
  return parsed.data;
}

export async function getMyYearlyWrap(
  token: string,
  ecYear?: number
): Promise<YearlyWrapResponse> {
  const qs = ecYear != null ? `?ec_year=${encodeURIComponent(String(ecYear))}` : '';
  const raw = await apiGet(`/profile/me/yearly-wrap${qs}`, token);
  const parsed = yearlyWrapResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed yearly wrap response');
  return parsed.data;
}
