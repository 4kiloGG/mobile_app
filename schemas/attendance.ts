import { z } from 'zod';

export const attendanceMethodEnum = z.enum(['qr', 'manual']);

export const attendanceCreateQRRequestSchema = z.object({
  student_id: z.string().optional(),
  qr_code: z.string().min(1, 'QR code is required'),
});

export const attendanceResponseSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  student_name: z.string().nullable().optional(),
  member_id: z.string().nullable().optional(),
  course_id: z.string().nullable().optional(),
  course_offering_id: z.string().nullable().optional(),
  week_id: z.string().nullable().optional(),
  event_id: z.string().nullable().optional(),
  run_id: z.string().nullable().optional(),
  week_number: z.number().int().nullable().optional(),
  timestamp: z.union([
    z.string().transform(str => new Date(str)),
    z.date(),
  ]),
  method: attendanceMethodEnum,
  recorded_by: z.string().nullable().optional(),
});

export const manualOutcomeEnum = z.enum([
  'marked',
  'already_marked',
  'not_registered',
  'student_not_found',
]);

/** Who can be marked by hand, and for an offering, its weeks. */
export const markingRosterSchema = z.object({
  students: z.array(z.object({
    id: z.string(),
    full_name: z.string().nullable().optional(),
    member_id: z.string().nullable().optional(),
    batch_year: z.number().int().nullable().optional(),
    year_of_study: z.number().int().nullable().optional(),
    already_marked: z.boolean().optional().default(false),
  })),
  weeks: z.array(z.object({
    id: z.string(),
    week_number: z.number().int(),
    title: z.string().nullable().optional(),
  })),
});
export type MarkingRoster = z.infer<typeof markingRosterSchema>;

export const manualMarkResultSchema = z.object({
  student_id: z.string(),
  outcome: manualOutcomeEnum,
  record: attendanceResponseSchema.nullable().optional(),
});

export const qrCodeResponseSchema = z.object({
  qr_code: z.string(),
  payload: z.string(),
  target_type: z.enum(['event', 'offering']),
  target_id: z.string(),
  expires_at: z.string(),
});

export const attendanceWeekSchema = z.object({
  week_number: z.number().int(),
  title: z.string().nullable().optional(),
  present: z.boolean(),
  timestamp: z.union([z.string().transform(str => new Date(str)), z.date()]).nullable().optional(),
  method: attendanceMethodEnum.nullable().optional(),
  course_offering_id: z.string().nullable().optional(),
});

export const runAttendanceSchema = z.object({
  run_id: z.string(),
  course_id: z.string(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  status: z.string(),
  weeks: z.array(attendanceWeekSchema),
  week_count: z.number().int(),
  present_count: z.number().int(),
});

export const eventAttendanceSchema = z.object({
  event_id: z.string(),
  title: z.string().nullable().optional(),
  starts_at: z.union([z.string().transform(str => new Date(str)), z.date()]).nullable().optional(),
  timestamp: z.union([z.string().transform(str => new Date(str)), z.date()]),
  method: attendanceMethodEnum,
});

export const myAttendanceResponseSchema = z.object({
  runs: z.array(runAttendanceSchema),
  events: z.array(eventAttendanceSchema),
});

/** Filters accepted by the staff attendance list (`GET /attendance`). Give one target. */
export interface AttendanceListParams {
  run_id?: string;
  course_id?: string;
  course_offering_id?: string;
  event_id?: string;
  student_id?: string;
  week_id?: string;
}

export type AttendanceCreateQRRequest = z.infer<typeof attendanceCreateQRRequestSchema>;
export type AttendanceResponse = z.infer<typeof attendanceResponseSchema>;
export type AttendanceMethod = z.infer<typeof attendanceMethodEnum>;
export type ManualOutcome = z.infer<typeof manualOutcomeEnum>;
export type ManualMarkResult = z.infer<typeof manualMarkResultSchema>;
export type QRCodeResponse = z.infer<typeof qrCodeResponseSchema>;
export type AttendanceWeek = z.infer<typeof attendanceWeekSchema>;
export type RunAttendance = z.infer<typeof runAttendanceSchema>;
export type EventAttendance = z.infer<typeof eventAttendanceSchema>;
export type MyAttendanceResponse = z.infer<typeof myAttendanceResponseSchema>;
