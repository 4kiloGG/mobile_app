import { apiPost, apiGet, apiDelete } from './api/client';
import { invalidateAttendanceWindow, invalidateOfferingSchedule } from './courses';
import { invalidateAttendanceCaches } from './cache/invalidate-attendance';
import {
  AttendanceCreateQRRequest,
  AttendanceListParams,
  AttendanceResponse,
  ManualMarkResult,
  MarkingRoster,
  MyAttendanceResponse,
  QRCodeResponse,
  attendanceResponseSchema,
  manualMarkResultSchema,
  markingRosterSchema,
  myAttendanceResponseSchema,
  qrCodeResponseSchema,
} from '../schemas/attendance';

export type AttendanceCreateManualRequest =
  | { course_offering_id: string; week_id: string; student_ids: string[] }
  | { event_id: string; student_ids: string[] };

export interface AttendanceListQuery extends AttendanceListParams {
  cursor?: string;
  limit?: number;
}

export interface AttendanceListPage {
  records: AttendanceResponse[];
  next_cursor: string | null;
}

function parseAttendanceRecords(raw: any): { records: AttendanceResponse[]; next_cursor: string | null } {
  const items = Array.isArray(raw?.records) ? raw.records : [];
  const records: AttendanceResponse[] = [];
  for (const item of items) {
    const parsed = attendanceResponseSchema.safeParse(item);
    if (parsed.success) records.push(parsed.data);
  }
  return {
    records,
    next_cursor: typeof raw?.next_cursor === 'string' ? raw.next_cursor : null,
  };
}

export async function markAttendanceQR(
  token: string,
  qrCode: string
): Promise<AttendanceResponse> {
  const requestData: AttendanceCreateQRRequest = {
    qr_code: qrCode,
  };

  const raw = await apiPost('/attendance/qr', requestData, token);

  const parsed = attendanceResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid attendance response format: ${parsed.error.message}`);
  }
  const attendance = parsed.data;
  const offeringId = attendance.course_offering_id ?? undefined;
  if (offeringId) {
    invalidateOfferingSchedule(offeringId);
    invalidateAttendanceWindow(offeringId);
  }
  invalidateAttendanceCaches();
  return attendance;
}

export async function getMyAttendance(
  token: string,
  runId?: string
): Promise<MyAttendanceResponse> {
  const qs = runId ? `?run_id=${encodeURIComponent(runId)}` : '';
  const raw = await apiGet(`/attendance/me${qs}`, token);
  const parsed = myAttendanceResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid my attendance response format: ${parsed.error.message}`);
  }
  return parsed.data;
}

function attendanceQueryString(params: AttendanceListQuery): string {
  const qs = new URLSearchParams();
  if (params.run_id) qs.append('run_id', params.run_id);
  if (params.course_offering_id) qs.append('course_offering_id', params.course_offering_id);
  if (params.week_id) qs.append('week_id', params.week_id);
  if (params.course_id) qs.append('course_id', params.course_id);
  if (params.event_id) qs.append('event_id', params.event_id);
  if (params.student_id) qs.append('student_id', params.student_id);
  if (params.cursor) qs.append('cursor', params.cursor);
  if (params.limit) qs.append('limit', String(params.limit));
  return qs.toString();
}

/** One page of the staff attendance list, keeping the cursor for the next page. */
export async function listAttendancePage(
  token: string,
  params: AttendanceListQuery
): Promise<AttendanceListPage> {
  const qs = attendanceQueryString(params);
  const raw = await apiGet(`/attendance${qs ? `?${qs}` : ''}`, token);
  return parseAttendanceRecords(raw);
}

/** All parsed records of one page of the staff attendance list. */
export async function listAttendance(
  token: string,
  params: AttendanceListQuery
): Promise<AttendanceResponse[]> {
  const page = await listAttendancePage(token, params);
  return page.records;
}

/** Undo one attendance record. 404 means someone already removed it: the list still refreshes. */
export async function deleteAttendance(recordId: string, token: string): Promise<boolean> {
  let removed = true;
  try {
    await apiDelete(`/attendance/${encodeURIComponent(recordId)}`, token);
  } catch (error: any) {
    if (error?.status !== 404) throw error;
    removed = false;
  }
  invalidateAttendanceCaches();
  return removed;
}

export const undoAttendance = deleteAttendance;

export async function generateOfferingQR(
  offeringId: string,
  token: string
): Promise<QRCodeResponse> {
  const raw = await apiGet(`/attendance/qr/offering/${offeringId}`, token);
  const parsed = qrCodeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Invalid QR code response format');
  }
  return parsed.data;
}

export async function generateEventQR(
  eventId: string,
  token: string
): Promise<QRCodeResponse> {
  const raw = await apiGet(`/attendance/qr/event/${eventId}`, token);
  const parsed = qrCodeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Invalid QR code response format');
  }
  return parsed.data;
}

/** The students to choose from: a run's registered students, or for an event every active student. */
export async function getMarkingRoster(
  token: string,
  target: { course_offering_id: string; week_id?: string } | { event_id: string },
): Promise<MarkingRoster> {
  const params = Object.entries(target).filter(([, value]) => Boolean(value)) as [string, string][];
  const raw = await apiGet(`/attendance/roster?${new URLSearchParams(params).toString()}`, token);
  const parsed = markingRosterSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Invalid student list format');
  return parsed.data;
}

export async function markAttendanceManual(
  token: string,
  payload: AttendanceCreateManualRequest
): Promise<ManualMarkResult[]> {
  const raw = await apiPost('/attendance/manual', payload, token);

  if (!Array.isArray(raw)) {
    throw new Error('Invalid manual attendance response format');
  }

  const results: ManualMarkResult[] = [];
  const invalidatedOfferings = new Set<string>();
  const fallbackOfferingId = 'course_offering_id' in payload ? payload.course_offering_id : undefined;

  for (const item of raw) {
    const parsed = manualMarkResultSchema.safeParse(item);
    if (!parsed.success) {
      throw new Error(`Invalid manual attendance item format: ${parsed.error.message}`);
    }
    const result = parsed.data;
    const offeringId = result.record?.course_offering_id ?? fallbackOfferingId;
    if (offeringId && !invalidatedOfferings.has(offeringId)) {
      invalidatedOfferings.add(offeringId);
      invalidateOfferingSchedule(offeringId);
      invalidateAttendanceWindow(offeringId);
    }
    results.push(result);
  }

  invalidateAttendanceCaches();
  return results;
}
