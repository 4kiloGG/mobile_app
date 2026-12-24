import { apiPost, apiGet } from './api/client';
import { invalidateAttendanceWindow, invalidateOfferingSchedule } from './courses';
import {
  AttendanceCreateQRRequest,
  AttendanceResponse,
  ManualMarkResult,
  MyAttendanceResponse,
  QRCodeResponse,
  attendanceResponseSchema,
  manualMarkResultSchema,
  myAttendanceResponseSchema,
  qrCodeResponseSchema,
} from '../schemas/attendance';

export type AttendanceCreateManualRequest =
  | { course_offering_id: string; week_id: string; student_ids: string[] }
  | { event_id: string; student_ids: string[] };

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

export async function listAttendance(
  token: string,
  params: { run_id?: string; course_offering_id?: string; week_id?: string; course_id?: string; event_id?: string }
): Promise<AttendanceResponse[]> {
  const qs = new URLSearchParams();
  if (params.run_id) qs.append('run_id', params.run_id);
  if (params.course_offering_id) qs.append('course_offering_id', params.course_offering_id);
  if (params.week_id) qs.append('week_id', params.week_id);
  if (params.course_id) qs.append('course_id', params.course_id);
  if (params.event_id) qs.append('event_id', params.event_id);

  const raw = await apiGet(`/attendance${qs.toString() ? `?${qs.toString()}` : ''}`, token);
  const items = Array.isArray(raw?.records) ? raw.records : [];
  const results: AttendanceResponse[] = [];
  for (const item of items) {
    const parsed = attendanceResponseSchema.safeParse(item);
    if (parsed.success) results.push(parsed.data);
  }
  return results;
}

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

  return results;
}
