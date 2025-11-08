import { z } from 'zod';

import { apiGet, apiPost } from '../api/client';
import {
  adminCoursesListSchema,
  courseDetailResponseSchema,
  courseResourcesListSchema,
  createResourcePayloadSchema,
  createResourceResponseSchema,
  myCoursesResponseSchema,
  resourceCommentsListSchema,
  resourceDetailSchema,
  resourceCommentSchema,
} from '@/schemas/courses';
import type {
  AdminCoursesList,
  CourseDetailResponse,
  CourseResourcesList,
  CreateResourcePayload,
  CreateResourceResponse,
  MyCoursesResponse,
  ResourceCommentsList,
  ResourceDetail,
  ResourceComment,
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

export async function fetchCourseResources(courseId: string, token: string): Promise<CourseResourcesList> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/resources`, token);
  return parseOrThrow(courseResourcesListSchema, raw, 'courseResources');
}

export async function createCourseResource(
  courseId: string,
  payload: CreateResourcePayload,
  token: string,
): Promise<CreateResourceResponse> {
  const rawPayload = createResourcePayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/resources`, rawPayload, token);
  return parseOrThrow(createResourceResponseSchema, raw, 'createResource');
}

export async function fetchResource(resourceId: string, token: string): Promise<ResourceDetail> {
  const raw = await apiGet(`/courses/resources/${encodeURIComponent(resourceId)}`, token);
  return parseOrThrow(resourceDetailSchema, raw, 'resourceDetail');
}

export async function fetchResourceComments(
  resourceId: string,
  token: string,
  params?: { cursor?: string; limit?: number; parent_id?: string },
): Promise<ResourceCommentsList> {
  const query: string[] = [];
  if (params?.cursor) query.push(`cursor=${encodeURIComponent(params.cursor)}`);
  if (typeof params?.limit === 'number') query.push(`limit=${params.limit}`);
  if (params?.parent_id) query.push(`parent_id=${encodeURIComponent(params.parent_id)}`);
  const suffix = query.length ? `?${query.join('&')}` : '';
  const raw = await apiGet(`/courses/resources/${encodeURIComponent(resourceId)}/comments${suffix}`, token);
  return parseOrThrow(resourceCommentsListSchema, raw, 'resourceComments');
}

export async function postResourceComment(
  resourceId: string,
  comment: Pick<ResourceComment, 'body' | 'sentiment' | 'parent_id'>,
  token: string,
): Promise<ResourceComment> {
  const payload = resourceCommentSchema.pick({ body: true, sentiment: true, parent_id: true }).parse(comment);
  const raw = await apiPost(`/courses/resources/${encodeURIComponent(resourceId)}/comments`, payload, token);
  return parseOrThrow(resourceCommentSchema, raw?.comment ?? raw, 'resourceComment');
}

