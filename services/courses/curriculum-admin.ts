import { z } from 'zod';
import { apiGet, apiPost, apiDelete, apiRequest } from '../api/client';
import {
  courseChapterSummarySchema,
  courseWeekDetailSchema,
  courseChapterSessionSummarySchema,
  sessionBlockSchema,
  sessionResourceSchema,
} from '@/schemas/courses';
import type {
  CourseChapterSummary,
  CourseWeekDetail,
  CourseChapterSessionSummary,
  SessionBlock,
  SessionResource,
} from '@/schemas/courses';

// Payload schemas (mirror backend requests)
export const createChapterPayloadSchema = z.object({
  sequence: z.number().int().min(1),
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  learning_objectives: z.array(z.string()).nullable().optional(),
});
export type CreateChapterPayload = z.infer<typeof createChapterPayloadSchema>;
export const createWeekPayloadSchema = z.object({
  week_number: z.number().int().min(1),
  title: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
});
export type CreateWeekPayload = z.infer<typeof createWeekPayloadSchema>;

export const createSessionPayloadSchema = z.object({
  chapter_id: z.string(),
  sequence_in_week: z.number().int().min(1),
  continuation_of: z.string().nullable().optional(),
  session_title: z.string().nullable().optional(),
  session_overview: z.string().nullable().optional(),
  is_final_segment: z.boolean().nullable().optional(),
});
export type CreateSessionPayload = z.infer<typeof createSessionPayloadSchema>;

export const updateSessionPayloadSchema = z.object({
  chapter_id: z.string().optional(),
  week_id: z.string().optional(),
  sequence_in_week: z.number().int().min(1).optional(),
  continuation_of: z.string().nullable().optional(),
  session_title: z.string().nullable().optional(),
  session_overview: z.string().nullable().optional(),
  is_final_segment: z.boolean().nullable().optional(),
});
export type UpdateSessionPayload = z.infer<typeof updateSessionPayloadSchema>;

export const createBlockPayloadSchema = z.object({
  block_type: z.enum(['summary','notes','discussion','assignment','resource_group','announcement','other']),
  heading: z.string().nullable().optional(),
  content: z.record(z.string(), z.any()).optional(),
  sequence: z.number().int().min(1).optional(),
});
export type CreateBlockPayload = z.infer<typeof createBlockPayloadSchema>;

export const updateBlockPayloadSchema = z.object({
  block_type: z.enum(['summary','notes','discussion','assignment','resource_group','announcement','other']).optional(),
  heading: z.string().nullable().optional(),
  content: z.record(z.string(), z.any()).optional(),
  sequence: z.number().int().min(1).optional(),
});
export type UpdateBlockPayload = z.infer<typeof updateBlockPayloadSchema>;

export const attachResourcePayloadSchema = z.object({
  resource_type: z.enum(['pdf','audio','video','image','link','document','other']),
  title: z.string(),
  description: z.string().nullable().optional(),
  url: z.string().nullable().optional(),
  storage_path: z.string().nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});
export type AttachResourcePayload = z.infer<typeof attachResourcePayloadSchema>;

export const updateResourcePayloadSchema = attachResourcePayloadSchema.partial();
export type UpdateResourcePayload = z.infer<typeof updateResourcePayloadSchema>;

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`[curriculum-admin] Failed to parse ${context}`, parsed.error);
    throw new Error(`Invalid ${context} response`);
  }
  return parsed.data;
}

// Chapters ------------------------------------------------------------------
export async function listChapters(courseId: string, token: string): Promise<CourseChapterSummary[]> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/chapters`, token);
  return parseOrThrow(z.array(courseChapterSummarySchema), raw, 'listChapters');
}

export async function createChapter(courseId: string, payload: CreateChapterPayload, token: string): Promise<CourseChapterSummary> {
  const body = createChapterPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/chapters`, body, token);
  return parseOrThrow(courseChapterSummarySchema, raw, 'createChapter');
}

// Weeks ---------------------------------------------------------------------
export async function createWeek(offeringId: string, payload: CreateWeekPayload, token: string): Promise<CourseWeekDetail> {
  const body = createWeekPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/offerings/${encodeURIComponent(offeringId)}/weeks`, body, token);
  return parseOrThrow(courseWeekDetailSchema, raw, 'createWeek');
}

// Sessions ------------------------------------------------------------------
export async function createSession(weekId: string, payload: CreateSessionPayload, token: string): Promise<CourseChapterSessionSummary> {
  const body = createSessionPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/weeks/${encodeURIComponent(weekId)}/sessions`, body, token);
  return parseOrThrow(courseChapterSessionSummarySchema, raw, 'createSession');
}

export async function updateSession(sessionId: string, payload: UpdateSessionPayload, token: string): Promise<CourseChapterSessionSummary> {
  const body = updateSessionPayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/sessions/${encodeURIComponent(sessionId)}`, { method: 'PATCH', body: JSON.stringify(body), token });
  return parseOrThrow(courseChapterSessionSummarySchema, raw, 'updateSession');
}

export async function deleteSession(sessionId: string, token: string): Promise<void> {
  await apiDelete(`/courses/sessions/${encodeURIComponent(sessionId)}`, token);
}

// Blocks --------------------------------------------------------------------
export async function createBlock(sessionId: string, payload: CreateBlockPayload, token: string): Promise<SessionBlock> {
  const body = createBlockPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/sessions/${encodeURIComponent(sessionId)}/blocks`, body, token);
  return parseOrThrow(sessionBlockSchema, raw, 'createBlock');
}

export async function updateBlock(blockId: string, payload: UpdateBlockPayload, token: string): Promise<SessionBlock> {
  const body = updateBlockPayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/blocks/${encodeURIComponent(blockId)}`, { method: 'PATCH', body: JSON.stringify(body), token });
  return parseOrThrow(sessionBlockSchema, raw, 'updateBlock');
}

export async function deleteBlock(blockId: string, token: string): Promise<void> {
  await apiDelete(`/courses/blocks/${encodeURIComponent(blockId)}`, token);
}

// Resources on blocks --------------------------------------------------------
export async function attachResource(blockId: string, payload: AttachResourcePayload, token: string): Promise<SessionResource> {
  const body = attachResourcePayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/blocks/${encodeURIComponent(blockId)}/resources`, body, token);
  return parseOrThrow(sessionResourceSchema, raw, 'attachResource');
}

export async function updateResource(resourceId: string, payload: UpdateResourcePayload, token: string): Promise<SessionResource> {
  const body = updateResourcePayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/resources/${encodeURIComponent(resourceId)}`, { method: 'PATCH', body: JSON.stringify(body), token });
  return parseOrThrow(sessionResourceSchema, raw, 'updateResource');
}

export async function deleteResource(resourceId: string, token: string): Promise<void> {
  await apiDelete(`/courses/resources/${encodeURIComponent(resourceId)}`, token);
}
