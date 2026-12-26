import { z } from 'zod';

export const quizQuestionSchema = z.object({
  id: z.string(),
  question_type: z.enum(['multiple_choice', 'multi_select', 'true_false', 'short_answer']),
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
  score: z.number().int(),
  max_score: z.number().int(),
  passed: z.boolean(),
  attempt_number: z.number().int(),
  submitted_at: z.string().nullable().optional(),
});
export type QuizAttempt = z.infer<typeof quizAttemptSchema>;

export const quizAttemptListSchema = z.object({ attempts: z.array(quizAttemptSchema) });

/** One option, several options, or the text of a short answer. */
export type QuizAnswer = string | string[];
