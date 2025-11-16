import { z } from 'zod';

import { apiDelete, apiGet, apiPost, apiRequest } from '../api/client';
import {
  quizQuestionAdminResponseSchema,
  quizQuestionCreateRequestSchema,
  quizQuestionSchema,
  quizQuestionUpdateRequestSchema,
  weekQuizCreateRequestSchema,
  weekQuizUpdateRequestSchema,
  weekQuizLearnerResponseSchema,
  quizAttemptSubmitRequestSchema,
  quizAttemptSummarySchema,
  quizAttemptListResponseSchema,
} from '@/schemas/courses';
import type {
  QuizQuestion,
  QuizQuestionAdminResponse,
  QuizQuestionCreateRequest,
  QuizQuestionUpdateRequest,
  WeekQuizCreateRequest,
  WeekQuizUpdateRequest,
  WeekQuizLearnerResponse,
  QuizAttemptSubmitRequest,
  QuizAttemptSummary,
  QuizAttemptListResponse,
} from '@/schemas/courses';

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`[courses/quizzes] Failed to parse ${context}`, parsed.error);
    throw new Error(`Invalid ${context} response`);
  }
  return parsed.data;
}

export async function fetchWeekQuizAdmin(weekId: string, token: string): Promise<QuizQuestionAdminResponse> {
  const raw = await apiGet(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, token);
  return parseOrThrow(quizQuestionAdminResponseSchema, raw, 'weekQuizAdmin');
}

export async function createWeekQuiz(
  weekId: string,
  payload: WeekQuizCreateRequest,
  token: string,
): Promise<QuizQuestionAdminResponse> {
  const body = weekQuizCreateRequestSchema.parse(payload);
  const raw = await apiPost(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, body, token);
  return parseOrThrow(quizQuestionAdminResponseSchema, raw, 'createWeekQuiz');
}

export async function updateWeekQuiz(
  quizId: string,
  payload: WeekQuizUpdateRequest,
  token: string,
): Promise<QuizQuestionAdminResponse> {
  const body = weekQuizUpdateRequestSchema.parse(payload);
  const raw = await apiRequest(`/courses/quizzes/${encodeURIComponent(quizId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  return parseOrThrow(quizQuestionAdminResponseSchema, raw, 'updateWeekQuiz');
}

export async function deleteWeekQuiz(weekId: string, token: string): Promise<void> {
  await apiDelete(`/courses/weeks/${encodeURIComponent(weekId)}/quiz`, token);
}

export async function createQuizQuestion(
  quizId: string,
  payload: QuizQuestionCreateRequest,
  token: string,
): Promise<QuizQuestion> {
  const body = quizQuestionCreateRequestSchema.parse(payload);
  const raw = await apiPost(`/courses/quizzes/${encodeURIComponent(quizId)}/questions`, body, token);
  return parseOrThrow(quizQuestionSchema, raw, 'createQuizQuestion');
}

export async function updateQuizQuestion(
  questionId: string,
  payload: QuizQuestionUpdateRequest,
  token: string,
): Promise<QuizQuestion> {
  const body = quizQuestionUpdateRequestSchema.parse(payload);
  const raw = await apiRequest(`/courses/quizzes/questions/${encodeURIComponent(questionId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  return parseOrThrow(quizQuestionSchema, raw, 'updateQuizQuestion');
}

export async function deleteQuizQuestion(questionId: string, token: string): Promise<void> {
  await apiDelete(`/courses/quizzes/questions/${encodeURIComponent(questionId)}`, token);
}

export async function fetchWeekQuizLearner(weekId: string, token: string): Promise<WeekQuizLearnerResponse> {
  const raw = await apiGet(`/courses/weeks/${encodeURIComponent(weekId)}/quiz/learner`, token);
  return parseOrThrow(weekQuizLearnerResponseSchema, raw, 'weekQuizLearner');
}

export async function submitWeekQuizAttempt(
  quizId: string,
  payload: QuizAttemptSubmitRequest,
  token: string,
): Promise<QuizAttemptSummary> {
  const body = quizAttemptSubmitRequestSchema.parse(payload);
  const raw = await apiPost(`/courses/quizzes/${encodeURIComponent(quizId)}/attempts`, body, token);
  return parseOrThrow(quizAttemptSummarySchema, raw, 'submitQuizAttempt');
}

export async function listQuizAttempts(quizId: string, token: string): Promise<QuizAttemptListResponse> {
  const raw = await apiGet(`/courses/quizzes/${encodeURIComponent(quizId)}/attempts`, token);
  return parseOrThrow(quizAttemptListResponseSchema, raw, 'listQuizAttempts');
}
