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

export const quizQuestionTypeEnum = z.enum([
  'multiple_choice',
  'multi_select',
  'true_false',
  'short_answer',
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

export const courseWeekQuizSchema = z.object({
  id: z.string(),
  week_id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  passing_score: z.number().int().min(0).default(0),
  time_limit_minutes: z.number().int().min(1).nullable().optional(),
  max_attempts: z.number().int().min(1).default(1),
  published: z.boolean().default(false),
  created_by: z.string().nullable().optional(),
  updated_by: z.string().nullable().optional(),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema,
});

export const weekQuizCreateRequestSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  passing_score: z.number().int().min(0).default(0),
  time_limit_minutes: z.number().int().min(1).nullable().optional(),
  max_attempts: z.number().int().min(1).default(1),
});

export const weekQuizUpdateRequestSchema = weekQuizCreateRequestSchema
  .extend({
    published: z.boolean().optional(),
  })
  .partial();

export const courseWeekQuizSummarySchema = z.object({
  quiz: courseWeekQuizSchema.nullable().optional(),
  question_count: z.number().int().min(0).default(0),
  max_score: z.number().int().min(0).default(0),
});

export const quizQuestionSchema = z.object({
  id: z.string(),
  quiz_id: z.string(),
  question_type: quizQuestionTypeEnum,
  prompt: z.string(),
  options: z.array(z.string()).default([]),
  answer_key: z.any().nullable().optional(),
  points: z.number().int().min(0).default(1),
  sequence: z.number().int().min(1).default(1),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema.nullable().optional(),
});

export const quizQuestionCreateRequestSchema = z.object({
  question_type: quizQuestionTypeEnum,
  prompt: z.string().min(1),
  options: z.array(z.string()).default([]),
  answer_key: z.any().nullable().optional(),
  points: z.number().int().min(0).default(1),
  sequence: z.number().int().min(1).nullable().optional(),
});

export const quizQuestionUpdateRequestSchema = quizQuestionCreateRequestSchema.partial();

export const quizQuestionAdminResponseSchema = z.object({
  quiz: courseWeekQuizSchema,
  questions: z.array(quizQuestionSchema).default([]),
});

export const quizQuestionLearnerSchema = quizQuestionSchema.pick({
  id: true,
  question_type: true,
  prompt: true,
  options: true,
  points: true,
  sequence: true,
});

export const quizAttemptAnswerSchema = z.object({
  question_id: z.string(),
  value: z.any(),
});

export const quizAttemptSummarySchema = z.object({
  attempt_id: z.string(),
  quiz_id: z.string(),
  student_id: z.string(),
  status: z.string(),
  score: z.number().int().min(0),
  max_score: z.number().int().min(0),
  passed: z.boolean(),
  attempt_number: z.number().int().min(1),
  started_at: isoDateTimeSchema,
  submitted_at: isoDateTimeSchema.nullable().optional(),
});

export const weekQuizLearnerResponseSchema = z.object({
  quiz: courseWeekQuizSchema,
  questions: z.array(quizQuestionLearnerSchema).default([]),
  attempt_number: z.number().int().min(1),
  max_attempts: z.number().int().min(1),
  remaining_attempts: z.number().int().min(0),
  status: z.string(),
  last_score: z.number().int().nullable().optional(),
  last_max_score: z.number().int().nullable().optional(),
});

export const quizAttemptSubmitRequestSchema = z.object({
  responses: z.array(quizAttemptAnswerSchema),
});

export const quizAttemptListResponseSchema = z.object({
  attempts: z.array(quizAttemptSummarySchema).default([]),
});

export const sessionWithChapterSchema = z.object({
  session: courseChapterSessionSummarySchema,
  chapter: courseChapterSummarySchema,
  blocks: z.array(sessionBlockSchema).optional().default([]),
});

export const courseWeekWithSessionsSchema = z.object({
  week: courseWeekDetailSchema,
  sessions: z.array(sessionWithChapterSchema).optional().default([]),
  quiz_summary: courseWeekQuizSummarySchema.nullable().optional(),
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
export type CourseWeekQuiz = z.infer<typeof courseWeekQuizSchema>;
export type CourseWeekQuizSummary = z.infer<typeof courseWeekQuizSummarySchema>;
export type WeekQuizCreateRequest = z.infer<typeof weekQuizCreateRequestSchema>;
export type WeekQuizUpdateRequest = z.infer<typeof weekQuizUpdateRequestSchema>;
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;
export type QuizQuestionAdminResponse = z.infer<typeof quizQuestionAdminResponseSchema>;
export type QuizQuestionCreateRequest = z.infer<typeof quizQuestionCreateRequestSchema>;
export type QuizQuestionUpdateRequest = z.infer<typeof quizQuestionUpdateRequestSchema>;
export type QuizQuestionLearner = z.infer<typeof quizQuestionLearnerSchema>;
export type WeekQuizLearnerResponse = z.infer<typeof weekQuizLearnerResponseSchema>;
export type QuizAttemptAnswer = z.infer<typeof quizAttemptAnswerSchema>;
export type QuizAttemptSubmitRequest = z.infer<typeof quizAttemptSubmitRequestSchema>;
export type QuizAttemptSummary = z.infer<typeof quizAttemptSummarySchema>;
export type QuizAttemptListResponse = z.infer<typeof quizAttemptListResponseSchema>;
export type SessionWithChapter = z.infer<typeof sessionWithChapterSchema>;
export type CourseWeekWithSessions = z.infer<typeof courseWeekWithSessionsSchema>;
export type CourseCurriculumResponse = z.infer<typeof courseCurriculumResponseSchema>;
export type AttendanceWindowStatus = z.infer<typeof attendanceWindowStatusSchema>;
