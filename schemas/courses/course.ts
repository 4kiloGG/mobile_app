import { z } from 'zod';

const isoDateSchema = z.union([
  z.string().min(1).transform((value) => new Date(value)),
  z.date(),
]);

const isoDateTimeSchema = isoDateSchema;

export const meetingDayEnum = z.enum([
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
]);

export const courseSchema = z.object({
  id: z.string(),
  code: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  status: z.string(),
  cover_image_url: z.string().nullable().optional(),
  created_at: isoDateTimeSchema,
});

export const courseSummarySchema = z.object({
  course_id: z.string(),
  code: z.string(),
  title: z.string(),
  status: z.string(),
  completed_at: isoDateTimeSchema.nullable().optional(),
});

export const myCoursesResponseSchema = z.object({
  items: z.array(courseSummarySchema),
});

export const sessionResourceTypeEnum = z.enum([
  'pdf',
  'audio',
  'video',
  'image',
  'link',
  'document',
  'other',
]);

export const courseResourceSchema = z.object({
  id: z.string(),
  course_id: z.string(),
  offering_id: z.string().nullable().optional(),
  session_id: z.string().nullable().optional(),
  block_id: z.string().nullable().optional(),
  resource_type: sessionResourceTypeEnum,
  title: z.string(),
  description: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  storage_path: z.string().nullable().optional(),
  cover_image_url: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
  session_date: isoDateSchema.nullable().optional(),
  duration_sec: z.number().nullable().optional(),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema.nullable().optional(),
  week_number: z.number().int().nullable().optional(),
  session_sequence_in_week: z.number().int().nullable().optional(),
  session_title: z.string().nullable().optional(),
  chapter_title: z.string().nullable().optional(),
});

export const courseResourcesListSchema = z.object({
  items: z.array(courseResourceSchema),
});

export const resourceDetailSchema = z.object({
  resource: courseResourceSchema,
});

export const createResourcePayloadSchema = z.object({
  title: z.string().min(1),
  resource_type: sessionResourceTypeEnum,
  description: z.string().nullable().optional(),
  session_date: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  storage_path: z.string().nullable().optional(),
  cover_image_url: z.string().nullable().optional(),
  duration_sec: z.number().int().nonnegative().nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  session_id: z.string().nullable().optional(),
  block_id: z.string().nullable().optional(),
});

export const createResourceResponseSchema = z.object({
  resource: courseResourceSchema,
});

export const adminCoursesListSchema = z.object({
  items: z.array(courseSchema),
});

export const courseDetailResponseSchema = z.object({
  course: courseSchema,
});

export const courseRecordingSchema = z.object({
  id: z.string(),
  course_id: z.string(),
  title: z.string(),
  session_date: isoDateSchema.nullable().optional(),
  audio_url: z.string(),
  cover_image_url: z.string().nullable().optional(),
  duration_sec: z.number().nullable().optional(),
  created_at: isoDateTimeSchema,
});

export const courseRecordingsListSchema = z.object({
  items: z.array(courseRecordingSchema),
});

export const recordingCommentSchema = z.object({
  id: z.string(),
  recording_id: z.string(),
  student_id: z.string(),
  author_name: z.string().nullable().optional(),
  body: z.string(),
  sentiment: z.string(),
  created_at: isoDateTimeSchema,
  parent_id: z.string().nullable().optional(),
  reply_count: z.number().optional().default(0),
});

export const recordingCommentsListSchema = z.object({
  comments: z.array(recordingCommentSchema),
  next_cursor: z.string().nullable().optional(),
  has_more: z.boolean().optional().default(false),
});

export const enrollmentListItemSchema = z.object({
  id: z.string().nullable().optional(),
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  completed_at: isoDateTimeSchema.nullable().optional(),
  student_name: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  academic_year: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  gender: z.string().nullable().optional(),
  enrolled_at: isoDateTimeSchema.nullable().optional(),
});

export const enrollmentCandidateSchema = z.object({
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  student_name: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  academic_year: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  gender: z.string().nullable().optional(),
});

export const enrollmentListSchema = z.object({
  items: z.array(enrollmentListItemSchema),
});

export const courseOfferingSchema = z.object({
  id: z.string(),
  course_id: z.string(),
  run_id: z.string().nullable().optional(),
  label: z.string().nullable().optional(),
  cohort: z.string().nullable().optional(),
  meeting_day: meetingDayEnum,
  meeting_time: z.string(),
  timezone: z.string(),
  attendance_window_minutes: z.number().nonnegative(),
  release_offset_minutes: z.number().nonnegative(),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema,
});

export const courseOfferingDetailSchema = courseOfferingSchema.extend({
  upcoming_week_number: z.number().int().nullable().optional(),
  total_weeks: z.number().int().nonnegative().default(0),
});

export type Course = z.infer<typeof courseSchema>;
export type CourseSummary = z.infer<typeof courseSummarySchema>;
export type MyCoursesResponse = z.infer<typeof myCoursesResponseSchema>;
export type SessionResourceType = z.infer<typeof sessionResourceTypeEnum>;
export type CourseResource = z.infer<typeof courseResourceSchema>;
export type CourseResourcesList = z.infer<typeof courseResourcesListSchema>;
export type ResourceDetail = z.infer<typeof resourceDetailSchema>;
export type CreateResourceResponse = z.infer<typeof createResourceResponseSchema>;
export type CreateResourcePayload = z.infer<typeof createResourcePayloadSchema>;
export type CourseRecording = z.infer<typeof courseRecordingSchema>;
export type RecordingComment = z.infer<typeof recordingCommentSchema>;
export type RecordingCommentsList = z.infer<typeof recordingCommentsListSchema>;
export type EnrollmentListItem = z.infer<typeof enrollmentListItemSchema>;
export type EnrollmentList = z.infer<typeof enrollmentListSchema>;
export type CourseOffering = z.infer<typeof courseOfferingSchema>;
export type CourseOfferingDetail = z.infer<typeof courseOfferingDetailSchema>;
export type AdminCoursesList = z.infer<typeof adminCoursesListSchema>;
export type CourseDetailResponse = z.infer<typeof courseDetailResponseSchema>;
