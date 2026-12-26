import { z } from 'zod';

import { courseOfferingDetailSchema, sessionResourceTypeEnum } from './course';

const isoDateTimeSchema = z.union([
  z.string().min(1).transform((value) => new Date(value)),
  z.date(),
]);

export const sessionBlockTypeEnum = z.enum([
  'summary',
  'notes',
  'discussion',
  'assignment',
  'resource_group',
  'announcement',
  'other',
]);

export const sessionResourceSchema = z.object({
  id: z.string(),
  block_id: z.string(),
  resource_type: sessionResourceTypeEnum,
  title: z.string(),
  description: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  storage_path: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional().default({}),
});

export const sessionBlockSchema = z.object({
  id: z.string(),
  session_id: z.string(),
  block_type: sessionBlockTypeEnum,
  heading: z.string().nullable().optional(),
  content: z.record(z.string(), z.any()).optional().default({}),
  sequence: z.number().int().min(1).default(1),
  resources: z.array(sessionResourceSchema).optional().default([]),
});

export const courseChapterSummarySchema = z.object({
  id: z.string(),
  course_id: z.string(),
  sequence: z.number().int().min(1),
  title: z.string(),
  description: z.string().nullable().optional(),
  learning_objectives: z.array(z.string()).optional().nullable(),
  created_at: isoDateTimeSchema,
});

export const courseChapterSessionSummarySchema = z.object({
  id: z.string(),
  chapter_id: z.string(),
  week_id: z.string(),
  sequence_in_week: z.number().int().min(1),
  continuation_of: z.string().nullable().optional(),
  session_title: z.string().nullable().optional(),
  session_overview: z.string().nullable().optional(),
  is_final_segment: z.boolean().optional().default(false),
  created_at: isoDateTimeSchema,
});

export const courseWeekSummarySchema = z.object({
  id: z.string(),
  offering_id: z.string(),
  week_number: z.number().int().min(1),
  title: z.string().nullable().optional(),
  is_published: z.boolean().default(false),
  released_at: isoDateTimeSchema.nullable().optional(),
});

export const courseWeekDetailSchema = courseWeekSummarySchema.extend({
  notes: z.string().nullable().optional(),
  created_at: isoDateTimeSchema,
});

export const sessionWithChapterSchema = z.object({
  session: courseChapterSessionSummarySchema,
  chapter: courseChapterSummarySchema,
  blocks: z.array(sessionBlockSchema).optional().default([]),
});

export const weekQuizSummarySchema = z.object({
  quiz: z.object({ id: z.string(), title: z.string(), published: z.boolean() }).nullable(),
  question_count: z.number().int().default(0),
});

export const courseWeekWithSessionsSchema = z.object({
  week: courseWeekDetailSchema,
  quiz_summary: weekQuizSummarySchema.nullable().optional(),
  sessions: z.array(sessionWithChapterSchema).optional().default([]),
});

export const courseCurriculumResponseSchema = z.object({
  offering: courseOfferingDetailSchema,
  weeks: z.array(courseWeekWithSessionsSchema).optional().default([]),
});

export const attendanceWindowStateEnum = z.enum([
  'upcoming',
  'open',
  'closed',
]);

export const attendanceWindowStatusSchema = z.object({
  window_open: z.boolean(),
  window_starts_at: isoDateTimeSchema,
  window_ends_at: isoDateTimeSchema,
  timezone: z.string(),
  window_state: attendanceWindowStateEnum.optional(),
  week: courseWeekWithSessionsSchema.nullable().optional(),
  offering_id: z.string().optional(),
});

export type SessionResource = z.infer<typeof sessionResourceSchema>;
export type SessionBlock = z.infer<typeof sessionBlockSchema>;
export type CourseChapterSummary = z.infer<typeof courseChapterSummarySchema>;
export type CourseChapterSessionSummary = z.infer<typeof courseChapterSessionSummarySchema>;
export type CourseWeekSummary = z.infer<typeof courseWeekSummarySchema>;
export type CourseWeekDetail = z.infer<typeof courseWeekDetailSchema>;
export type SessionWithChapter = z.infer<typeof sessionWithChapterSchema>;
export type CourseWeekWithSessions = z.infer<typeof courseWeekWithSessionsSchema>;
export type CourseCurriculumResponse = z.infer<typeof courseCurriculumResponseSchema>;
export type AttendanceWindowStatus = z.infer<typeof attendanceWindowStatusSchema>;
