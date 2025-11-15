import { apiPost, apiGet } from './api/client';
import { invalidateAttendanceWindow, invalidateOfferingSchedule } from './courses';
import { 
  AttendanceCreateQRRequest, 
  AttendanceResponse, 
  QRCodeResponse,
  attendanceResponseSchema,
  qrCodeResponseSchema
} from '../schemas/attendance';

interface AttendanceCreateManualRequest {
  moderator_id: string;
  course_id?: string;
  course_offering_id?: string;
  week_id?: string;
  event_id?: string;
  student_ids: string[];
}

export async function markAttendanceQR(
  token: string, 
  qrCode: string
): Promise<AttendanceResponse> {
  // Backend expects AttendanceCreateQRRequest with student_id and qr_code
  // The backend will validate that student_id matches the authenticated user
  const requestData: AttendanceCreateQRRequest = {
    student_id: '', // Backend will resolve this from token and validate
    qr_code: qrCode
  };
  
  const raw = await apiPost('/attendance/qr', requestData, token);
  console.log('Raw attendance response:', JSON.stringify(raw, null, 2));
  
  const parsed = attendanceResponseSchema.safeParse(raw);
  if (!parsed.success) {
    console.error('Schema validation failed:', parsed.error);
    console.error('Expected schema fields:', Object.keys(attendanceResponseSchema.shape || {}));
    console.error('Received data:', raw);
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

export async function listAttendance(
  token: string,
  params: { course_offering_id?: string; week_id?: string; course_id?: string; event_id?: string }
): Promise<AttendanceResponse[]> {
  const qs = new URLSearchParams();
  if (params.course_offering_id) qs.append('course_offering_id', params.course_offering_id);
  if (params.week_id) qs.append('week_id', params.week_id);
  if (params.course_id) qs.append('course_id', params.course_id);
  if (params.event_id) qs.append('event_id', params.event_id);

  const raw = await apiGet(`/attendance${qs.toString() ? `?${qs.toString()}` : ''}`, token);
  // Backend returns an envelope: { records: AttendanceResponse[], next_cursor, has_more }
  const items = Array.isArray(raw?.records) ? raw.records : [];
  const results: AttendanceResponse[] = [];
  for (const item of items) {
    const parsed = attendanceResponseSchema.safeParse(item);
    if (parsed.success) results.push(parsed.data);
  }
  return results;
}

export async function generateCourseQR(
  courseId: string,
  token: string
): Promise<QRCodeResponse> {
  const raw = await apiGet(`/attendance/qr/course/${courseId}`, token);
  const parsed = qrCodeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Invalid QR code response format');
  }
  return parsed.data;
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
): Promise<AttendanceResponse[]> {
  const raw = await apiPost('/attendance/manual', payload, token);
  
  // Validate array of attendance responses
  if (!Array.isArray(raw)) {
    throw new Error('Invalid manual attendance response format');
  }
  
  const results: AttendanceResponse[] = [];
  for (const item of raw) {
    const parsed = attendanceResponseSchema.safeParse(item);
    if (!parsed.success) {
      console.error('Invalid attendance item:', parsed.error);
      continue; // Skip invalid items but continue processing
    }
    const attendance = parsed.data;
    const offeringId = attendance.course_offering_id ?? payload.course_offering_id ?? undefined;
    if (offeringId) {
      invalidateOfferingSchedule(offeringId);
      invalidateAttendanceWindow(offeringId);
    }
    results.push(attendance);
  }
  
  return results;
}