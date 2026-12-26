import { z } from 'zod';

import { apiGet, apiPost } from './api/client';
import { learnerQuizSchema, quizAttemptListSchema, quizAttemptSchema } from '@/schemas/quizzes';
import type { LearnerQuiz, QuizAnswer, QuizAttempt } from '@/schemas/quizzes';

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error(`Malformed ${context} response`);
  return parsed.data;
}

export async function getWeekQuiz(token: string, weekId: string): Promise<LearnerQuiz> {
  const raw = await apiGet(`/courses/weeks/${encodeURIComponent(weekId)}/quiz/learner`, token);
  return parseOrThrow(learnerQuizSchema, raw, 'quiz');
}

export async function submitQuizAttempt(
  token: string,
  quizId: string,
  answers: Record<string, QuizAnswer>
): Promise<QuizAttempt> {
  const responses = Object.entries(answers).map(([question_id, value]) => ({ question_id, value }));
  const raw = await apiPost(`/courses/quizzes/${encodeURIComponent(quizId)}/attempts`, { responses }, token);
  return parseOrThrow(quizAttemptSchema, raw, 'quiz attempt');
}

/** The student's own attempts, newest first. */
export async function listMyQuizAttempts(token: string, quizId: string): Promise<QuizAttempt[]> {
  const raw = await apiGet(`/courses/quizzes/${encodeURIComponent(quizId)}/attempts/me`, token);
  return parseOrThrow(quizAttemptListSchema, raw, 'quiz attempts').attempts;
}
