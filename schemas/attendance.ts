import { z } from 'zod';

export const attendanceMethodEnum = z.enum(['qr', 'manual']);

export const attendanceCreateQRRequestSchema = z.object({
  student_id: z.string(),
  qr_code: z.string().min(1, 'QR code is required')
});

export const attendanceResponseSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  course_id: z.string().nullable().optional(),
  course_offering_id: z.string().nullable().optional(),
  week_id: z.string().nullable().optional(),
  event_id: z.string().nullable().optional(),
  timestamp: z.union([
    z.string().transform(str => new Date(str)),
    z.date()
  ]),
  method: attendanceMethodEnum,
  recorded_by: z.string().nullable().optional()
});

export const qrCodeResponseSchema = z.object({
  qr_code: z.string(),
  payload: z.string(),
  target_type: z.enum(['course', 'event', 'offering']),
  target_id: z.string()
});

export type AttendanceCreateQRRequest = z.infer<typeof attendanceCreateQRRequestSchema>;
export type AttendanceResponse = z.infer<typeof attendanceResponseSchema>;
export type AttendanceMethod = z.infer<typeof attendanceMethodEnum>;
export type QRCodeResponse = z.infer<typeof qrCodeResponseSchema>;