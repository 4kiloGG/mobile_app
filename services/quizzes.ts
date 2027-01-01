import { z } from 'zod';

import { apiDelete, apiGet, apiPost, apiRequest } from './api/client';
import {
  adminQuizQuestionSchema,
  adminQuizResponseSchema,
  learnerQuizSchema,
  quizAttemptListSchema,
  quizAttemptSchema,
  quizQuestionCreatePayloadSchema,
  quizQuestionUpdatePayloadSchema,
  weekQuizCreatePayloadSchema,
  weekQuizUpdatePayloadSchema,
} from '@/schemas/quizzes';
import type {
  AdminQuizQuestion,
  AdminWeekQuiz,
  LearnerQuiz,
  QuizAnswer,
  QuizAttempt,
  QuizQuestionCreatePayload,
  QuizQuestionUpdatePayload,
  WeekQuizCreatePayload,
  WeekQuizUpdatePayload,
} from '@/schemas/quizzes';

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

// Admin quiz management ------------------------------------------------------
export async function getWeekQuizAdmin(token: string, weekId: string): Promise<AdminWeekQuiz | null> {
  try {
    const raw = await apiGet(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, token);
    return parseOrThrow(adminQuizResponseSchema, raw, 'admin quiz');
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function createWeekQuiz(
  token: string,
  weekId: string,
  payload: WeekQuizCreatePayload
): Promise<AdminWeekQuiz> {
  const body = weekQuizCreatePayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, body, token);
  return parseOrThrow(adminQuizResponseSchema, raw, 'create week quiz');
}

export async function updateWeekQuiz(
  token: string,
  quizId: string,
  payload: WeekQuizUpdatePayload
): Promise<AdminWeekQuiz> {
  const body = weekQuizUpdatePayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/quizzes/${encodeURIComponent(quizId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  return parseOrThrow(adminQuizResponseSchema, raw, 'update week quiz');
}

export async function deleteWeekQuiz(token: string, weekId: string): Promise<void> {
  await apiDelete(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, token);
}

export async function createQuizQuestion(
  token: string,
  quizId: string,
  payload: QuizQuestionCreatePayload
): Promise<AdminQuizQuestion> {
  const body = quizQuestionCreatePayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/quizzes/${encodeURIComponent(quizId)}/questions`, body, token);
  return parseOrThrow(adminQuizQuestionSchema, raw, 'create quiz question');
}

export async function updateQuizQuestion(
  token: string,
  questionId: string,
  payload: QuizQuestionUpdatePayload
): Promise<AdminQuizQuestion> {
  const body = quizQuestionUpdatePayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/quizzes/questions/${encodeURIComponent(questionId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  return parseOrThrow(adminQuizQuestionSchema, raw, 'update quiz question');
}

export async function deleteQuizQuestion(token: string, questionId: string): Promise<void> {
  await apiDelete(`/courses/quizzes/questions/${encodeURIComponent(questionId)}`, token);
}

export async function listQuizAttemptsAdmin(token: string, quizId: string): Promise<QuizAttempt[]> {
  const raw = await apiGet(`/courses/quizzes/${encodeURIComponent(quizId)}/attempts`, token);
  return parseOrThrow(quizAttemptListSchema, raw, 'admin quiz attempts').attempts;
}
