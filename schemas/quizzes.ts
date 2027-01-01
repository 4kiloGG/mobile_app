import { z } from 'zod';

export const quizQuestionTypeSchema = z.enum(['multiple_choice', 'multi_select', 'true_false', 'short_answer']);
export type QuizQuestionType = z.infer<typeof quizQuestionTypeSchema>;

export const quizQuestionSchema = z.object({
  id: z.string(),
  question_type: quizQuestionTypeSchema,
  prompt: z.string(),
  options: z.array(z.string()).optional().default([]),
  points: z.number().int(),
  sequence: z.number().int(),
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

export const learnerQuizSchema = z.object({
  quiz: z.object({
    id: z.string(),
    week_id: z.string(),
    title: z.string(),
    description: z.string().nullable().optional(),
    /** Pass mark, as a percentage of the quiz's points. */
    passing_score: z.number().int(),
    time_limit_minutes: z.number().int().nullable().optional(),
  }),
  questions: z.array(quizQuestionSchema),
  max_attempts: z.number().int(),
  remaining_attempts: z.number().int(),
  /** The last attempt's result: `not_started`, `passed` or `failed`. */
  status: z.string(),
});
export type LearnerQuiz = z.infer<typeof learnerQuizSchema>;

export const quizAttemptSchema = z.object({
  attempt_id: z.string(),
  quiz_id: z.string(),
  student_id: z.string().optional(),
  status: z.string().optional(),
  score: z.number().int(),
  max_score: z.number().int(),
  passed: z.boolean(),
  attempt_number: z.number().int(),
  started_at: z.string().nullable().optional(),
  submitted_at: z.string().nullable().optional(),
});
export type QuizAttempt = z.infer<typeof quizAttemptSchema>;

export const quizAttemptListSchema = z.object({ attempts: z.array(quizAttemptSchema) });

/** One option, several options, or the text of a short answer. */
export type QuizAnswer = string | string[];

// Admin schemas ---------------------------------------------------------------
export const adminQuizSchema = z.object({
  id: z.string(),
  week_id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  passing_score: z.number().int(),
  time_limit_minutes: z.number().int().nullable().optional(),
  max_attempts: z.number().int(),
  published: z.boolean(),
  created_by: z.string().nullable().optional(),
  updated_by: z.string().nullable().optional(),
  created_at: z.string().optional(),
  updated_at: z.string().optional(),
});
export type AdminQuiz = z.infer<typeof adminQuizSchema>;

export const adminQuizQuestionSchema = quizQuestionSchema.extend({
  quiz_id: z.string().optional(),
  answer_key: z.any(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type AdminQuizQuestion = z.infer<typeof adminQuizQuestionSchema>;

export const adminQuizResponseSchema = z.object({
  quiz: adminQuizSchema,
  questions: z.array(adminQuizQuestionSchema),
});
export type AdminWeekQuiz = z.infer<typeof adminQuizResponseSchema>;

export const weekQuizCreatePayloadSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  passing_score: z.number().int().min(0).max(100).optional(),
  time_limit_minutes: z.number().int().positive().nullable().optional(),
  max_attempts: z.number().int().positive().optional(),
});
export type WeekQuizCreatePayload = z.infer<typeof weekQuizCreatePayloadSchema>;

export const weekQuizUpdatePayloadSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().nullable().optional(),
  passing_score: z.number().int().min(0).max(100).optional(),
  time_limit_minutes: z.number().int().positive().nullable().optional(),
  max_attempts: z.number().int().positive().optional(),
  published: z.boolean().optional(),
});
export type WeekQuizUpdatePayload = z.infer<typeof weekQuizUpdatePayloadSchema>;

export const quizQuestionCreatePayloadSchema = z.object({
  question_type: quizQuestionTypeSchema,
  prompt: z.string().min(1),
  options: z.array(z.string()).default([]),
  answer_key: z.any(),
  points: z.number().int().min(0).optional(),
  sequence: z.number().int().min(1).optional(),
});
export type QuizQuestionCreatePayload = z.infer<typeof quizQuestionCreatePayloadSchema>;

export const quizQuestionUpdatePayloadSchema = z.object({
  prompt: z.string().min(1).optional(),
  options: z.array(z.string()).optional(),
  answer_key: z.any().optional(),
  points: z.number().int().min(0).optional(),
  sequence: z.number().int().min(1).optional(),
});
export type QuizQuestionUpdatePayload = z.infer<typeof quizQuestionUpdatePayloadSchema>;
