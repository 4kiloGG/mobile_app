import { apiGet } from './api/client';
import {
  AttendanceOverview,
  RunAttendanceAnalytics,
  StudentScorecard,
  attendanceOverviewSchema,
  runAttendanceAnalyticsSchema,
  studentScorecardSchema,
} from '@/schemas/attendance-analytics';

export async function getMyScorecard(token: string, ecYear?: number): Promise<StudentScorecard> {
  const qs = ecYear != null ? `?ec_year=${encodeURIComponent(String(ecYear))}` : '';
  const raw = await apiGet(`/attendance/scorecard/me${qs}`, token);
  const parsed = studentScorecardSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed scorecard response');
  return parsed.data;
}

export async function getStudentScorecard(
  token: string,
  studentId: string,
  ecYear?: number
): Promise<StudentScorecard> {
  const qs = ecYear != null ? `?ec_year=${encodeURIComponent(String(ecYear))}` : '';
  const raw = await apiGet(`/attendance/scorecard/students/${encodeURIComponent(studentId)}${qs}`, token);
  const parsed = studentScorecardSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed student scorecard response');
  return parsed.data;
}

export async function getRunAttendanceAnalytics(
  token: string,
  runId: string
): Promise<RunAttendanceAnalytics> {
  const raw = await apiGet(`/attendance/analytics/runs/${encodeURIComponent(runId)}`, token);
  const parsed = runAttendanceAnalyticsSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed run analytics response');
  return parsed.data;
}

export async function getAttendanceOverview(
  token: string,
  params: { ec_year?: number; batch_year?: number } = {}
): Promise<AttendanceOverview> {
  const q: string[] = [];
  if (params.ec_year != null) q.push(`ec_year=${encodeURIComponent(String(params.ec_year))}`);
  if (params.batch_year != null) q.push(`batch_year=${encodeURIComponent(String(params.batch_year))}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const raw = await apiGet(`/attendance/analytics/overview${qs}`, token);
  const parsed = attendanceOverviewSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed attendance overview response');
  return parsed.data;
}
