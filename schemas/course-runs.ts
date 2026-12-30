import { z } from 'zod';

export const runStatusEnum = z.enum(['open', 'closed', 'completed']);
export const dispatchModeEnum = z.enum([
  'auto_register_batch',
  'request_batch',
  'request_students',
]);
export const dispatchChannelEnum = z.enum(['in_app', 'push', 'email', 'telegram']);
export const registrationRequestStatusEnum = z.enum([
  'pending',
  'accepted',
  'declined',
  'cancelled',
]);
export const telegramInvitationStatusEnum = z.enum(['queued', 'sent', 'failed', 'skipped']);

export const courseRunSchema = z.object({
  id: z.string(),
  course_id: z.string(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  semester_id: z.string().nullable().optional(),
  spans_full_year: z.boolean().optional().default(false),
  starts_on: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
  extended_until: z.string().nullable().optional(),
  status: runStatusEnum,
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type CourseRun = z.infer<typeof courseRunSchema>;

export const courseRunListResponseSchema = z.object({
  items: z.array(courseRunSchema),
});

export const courseRunDispatchResponseSchema = z.object({
  run_id: z.string(),
  mode: dispatchModeEnum,
  enrolled_count: z.number().int().optional().default(0),
  invited_count: z.number().int().optional().default(0),
  already_enrolled_count: z.number().int().optional().default(0),
  already_invited_count: z.number().int().optional().default(0),
  skipped_count: z.number().int().optional().default(0),
  channel_summary: z.record(z.string(), z.any()).optional().default({}),
});
export type CourseRunDispatchResponse = z.infer<typeof courseRunDispatchResponseSchema>;

export const courseRegistrationRequestItemSchema = z.object({
  id: z.string(),
  run_id: z.string(),
  course_id: z.string(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  student_name: z.string().nullable().optional(),
  status: registrationRequestStatusEnum,
  note: z.string().nullable().optional(),
  channels_sent: z.array(z.string()).optional().default([]),
  telegram_status: telegramInvitationStatusEnum.nullable().optional(),
  telegram_error: z.string().nullable().optional(),
  telegram_sent_at: z.string().nullable().optional(),
  responded_at: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
});
export type CourseRegistrationRequestItem = z.infer<typeof courseRegistrationRequestItemSchema>;

export const courseRegistrationRequestListResponseSchema = z.object({
  items: z.array(courseRegistrationRequestItemSchema),
  telegram_counts: z.record(z.string(), z.number().int().nonnegative()).nullable().optional(),
});
export type CourseRegistrationRequestListResponse = z.infer<typeof courseRegistrationRequestListResponseSchema>;

export const respondRegistrationRequestResponseSchema = z.object({
  request: courseRegistrationRequestItemSchema,
  enrolled: z.boolean(),
});
export type RespondRegistrationRequestResponse = z.infer<typeof respondRegistrationRequestResponseSchema>;
export type DispatchMode = z.infer<typeof dispatchModeEnum>;
export type DispatchChannel = z.infer<typeof dispatchChannelEnum>;
export type RegistrationRequestStatus = z.infer<typeof registrationRequestStatusEnum>;

export const openCourseRunSchema = z.object({
  id: z.string(),
  course_id: z.string(),
  course_code: z.string().nullable().optional(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  starts_on: z.string().nullable().optional(),
  ends_on: z.string().nullable().optional(),
  extended_until: z.string().nullable().optional(),
  /** The run is open to the student's batch. */
  can_register: z.boolean(),
  registered: z.boolean(),
});
export type OpenCourseRun = z.infer<typeof openCourseRunSchema>;

export const openCourseRunListResponseSchema = z.object({
  items: z.array(openCourseRunSchema),
});

export const courseRegistrationSchema = z.object({
  run_id: z.string(),
  course_id: z.string(),
  already_registered: z.boolean(),
});
export type CourseRegistration = z.infer<typeof courseRegistrationSchema>;

export const registrationQrSchema = z.object({
  run_id: z.string(),
  payload: z.string(),
  /** Base64 PNG. */
  qr_code: z.string(),
});
export type RegistrationQr = z.infer<typeof registrationQrSchema>;
