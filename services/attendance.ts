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