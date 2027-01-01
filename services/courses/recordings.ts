import { z } from 'zod';

import { apiGet, apiPost } from '../api/client';
import {
  courseRecordingSchema,
  courseRecordingsListSchema,
  recordingCommentSchema,
  recordingCommentsListSchema,
} from '@/schemas/courses';
import type { CourseRecording, RecordingComment, RecordingCommentsList } from '@/schemas/courses';

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error(`Invalid ${context} response`);
  return parsed.data;
}

export interface CreateCourseRecordingPayload {
  title: string;
  audio_url: string;
  session_date?: string | null;
  cover_image_url?: string | null;
  duration_sec?: number | null;
}

export async function createCourseRecording(
  token: string,
  courseId: string,
  payload: CreateCourseRecordingPayload,
): Promise<CourseRecording> {
  const raw = await apiPost(
    `/courses/${encodeURIComponent(courseId)}/recordings`,
    payload,
    token,
  );
  return parseOrThrow(courseRecordingSchema, raw?.recording, 'create recording');
}

export async function listCourseRecordings(token: string, courseId: string): Promise<CourseRecording[]> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/recordings`, token);
  return parseOrThrow(courseRecordingsListSchema, raw, 'recordings').items;
}

export async function getRecording(token: string, recordingId: string): Promise<CourseRecording> {
  const raw = await apiGet(`/courses/recordings/${encodeURIComponent(recordingId)}`, token);
  return parseOrThrow(courseRecordingSchema, raw?.recording, 'recording');
}

/** Comments on a recording, or with `parentId` the replies to one of them. */
export async function listRecordingComments(
  token: string,
  recordingId: string,
  { cursor, limit, parentId }: { cursor?: string | null; limit: number; parentId?: string },
): Promise<RecordingCommentsList> {
  const qs = new URLSearchParams({ limit: String(limit) });
  if (cursor) qs.append('cursor', cursor);
  if (parentId) qs.append('parent_id', parentId);
  const raw = await apiGet(`/courses/recordings/${encodeURIComponent(recordingId)}/comments?${qs}`, token);
  return parseOrThrow(recordingCommentsListSchema, raw, 'recording comments');
}

export async function createRecordingComment(
  token: string,
  recordingId: string,
  { body, parentId }: { body: string; parentId?: string },
): Promise<RecordingComment> {
  const raw = await apiPost(
    `/courses/recordings/${encodeURIComponent(recordingId)}/comments`,
    { body, parent_id: parentId },
    token,
  );
  return parseOrThrow(recordingCommentSchema, raw?.comment, 'recording comment');
}
