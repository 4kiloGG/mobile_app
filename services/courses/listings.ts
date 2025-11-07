import { z } from 'zod';

import { apiGet, apiPost } from '../api/client';
import {
  adminCoursesListSchema,
  courseDetailResponseSchema,
  courseRecordingsListSchema,
  createRecordingPayloadSchema,
  createRecordingResponseSchema,
  myCoursesResponseSchema,
  recordingCommentsListSchema,
  recordingDetailSchema,
  recordingCommentSchema,
} from '@/schemas/courses';
import type {
  AdminCoursesList,
  CourseDetailResponse,
  CourseRecordingsList,
  CreateRecordingPayload,
  CreateRecordingResponse,
  MyCoursesResponse,
  RecordingCommentsList,
  RecordingDetail,
  RecordingComment,
} from '@/schemas/courses';

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`[courses] Failed to parse ${context}`, parsed.error);
    throw new Error(`Invalid ${context} response`);
  }
  return parsed.data;
}

export async function fetchMyCourses(token: string): Promise<MyCoursesResponse> {
  const raw = await apiGet('/courses/my', token);
  return parseOrThrow(myCoursesResponseSchema, raw, 'myCourses');
}

export async function fetchAdminCourses(token: string): Promise<AdminCoursesList> {
  const raw = await apiGet('/courses/', token);
  return parseOrThrow(adminCoursesListSchema, raw, 'adminCourses');
}

export async function fetchCourseDetail(courseId: string, token: string): Promise<CourseDetailResponse> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}`, token);
  return parseOrThrow(courseDetailResponseSchema, raw, 'courseDetail');
}

export async function fetchCourseRecordings(courseId: string, token: string): Promise<CourseRecordingsList> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/recordings`, token);
  return parseOrThrow(courseRecordingsListSchema, raw, 'courseRecordings');
}

export async function createCourseRecording(
  courseId: string,
  payload: CreateRecordingPayload,
  token: string,
): Promise<CreateRecordingResponse> {
  const rawPayload = createRecordingPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/recordings`, rawPayload, token);
  return parseOrThrow(createRecordingResponseSchema, raw, 'createRecording');
}

export async function fetchRecording(recordingId: string, token: string): Promise<RecordingDetail> {
  const raw = await apiGet(`/courses/recordings/${encodeURIComponent(recordingId)}`, token);
  return parseOrThrow(recordingDetailSchema, raw, 'recordingDetail');
}

export async function fetchRecordingComments(
  recordingId: string,
  token: string,
  params?: { cursor?: string; limit?: number; parent_id?: string },
): Promise<RecordingCommentsList> {
  const query: string[] = [];
  if (params?.cursor) query.push(`cursor=${encodeURIComponent(params.cursor)}`);
  if (typeof params?.limit === 'number') query.push(`limit=${params.limit}`);
  if (params?.parent_id) query.push(`parent_id=${encodeURIComponent(params.parent_id)}`);
  const suffix = query.length ? `?${query.join('&')}` : '';
  const raw = await apiGet(`/courses/recordings/${encodeURIComponent(recordingId)}/comments${suffix}`, token);
  return parseOrThrow(recordingCommentsListSchema, raw, 'recordingComments');
}

export async function postRecordingComment(
  recordingId: string,
  comment: Pick<RecordingComment, 'body' | 'sentiment' | 'parent_id'>,
  token: string,
): Promise<RecordingComment> {
  const payload = recordingCommentSchema.pick({ body: true, sentiment: true, parent_id: true }).parse(comment);
  const raw = await apiPost(`/courses/recordings/${encodeURIComponent(recordingId)}/comments`, payload, token);
  return parseOrThrow(recordingCommentSchema, raw?.comment ?? raw, 'recordingComment');
}

