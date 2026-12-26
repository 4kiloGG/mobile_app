import { z } from 'zod';

import { apiDelete, apiGet, apiPost, apiRequest } from '../api/client';
import {
  createCoursePayloadSchema,
  createCourseResponseSchema,
  deleteEnrollmentResponseSchema,
  enrollmentListSchema,
  updateCoursePayloadSchema,
  updateCourseResponseSchema,
  upsertEnrollmentPayloadSchema,
  upsertEnrollmentResponseSchema,
} from '@/schemas/courses';
import type {
  CreateCoursePayload,
  CreateCourseResponse,
  DeleteEnrollmentResponse,
  EnrollmentList,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
} from '@/schemas/courses';

function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`[courses-admin] Failed to parse ${context}`, parsed.error);
    throw new Error(`Invalid ${context} response`);
  }
  return parsed.data;
}

export async function createCourse(payload: CreateCoursePayload, token: string): Promise<CreateCourseResponse> {
  const body = createCoursePayloadSchema.parse(payload);
  const raw = await apiPost('/courses/', body, token);
  return parseOrThrow(createCourseResponseSchema, raw, 'createCourse');
}

export async function updateCourse(
  courseId: string,
  payload: UpdateCoursePayload,
  token: string,
): Promise<UpdateCourseResponse> {
  const body = updateCoursePayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/${encodeURIComponent(courseId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  return parseOrThrow(updateCourseResponseSchema, raw, 'updateCourse');
}

export async function upsertEnrollments(
  courseId: string,
  payload: UpsertEnrollmentPayload,
  token: string,
): Promise<UpsertEnrollmentResponse> {
  const body = upsertEnrollmentPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/enrollments`, body, token);
  return parseOrThrow(upsertEnrollmentResponseSchema, raw, 'upsertEnrollment');
}

export async function fetchEnrollments(courseId: string, token: string): Promise<EnrollmentList> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/enrollments`, token);
  return parseOrThrow(enrollmentListSchema, raw, 'enrollments');
}

export async function deleteEnrollment(
  courseId: string,
  enrollmentId: string,
  token: string,
): Promise<DeleteEnrollmentResponse> {
  const raw = await apiDelete(`/courses/${encodeURIComponent(courseId)}/enrollments/${encodeURIComponent(enrollmentId)}`, token);
  return parseOrThrow(deleteEnrollmentResponseSchema, raw ?? { deleted: true, enrollment_id: enrollmentId }, 'deleteEnrollment');
}
