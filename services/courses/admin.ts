import { z } from 'zod';

import { apiDelete, apiGet, apiPost } from '../api/client';
import {
  createCoursePayloadSchema,
  createCourseResponseSchema,
  deleteEnrollmentResponseSchema,
  enrollmentListSchema,
  enrollmentCandidatesSchema,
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
  EnrollmentCandidates,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
} from '@/schemas/courses';

export type EnrollmentFilterParams = {
  search?: string;
  department?: string;
  batch?: string;
  gender?: string;
};

export type EnrollmentCandidateFilterParams = EnrollmentFilterParams & {
  limit?: number;
};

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
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}`, body, token);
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

export async function fetchEnrollments(
  courseId: string,
  token: string,
  filters: EnrollmentFilterParams = {},
): Promise<EnrollmentList> {
  const params = new URLSearchParams();
  const append = (key: string, value?: string) => {
    if (!value) return;
    const trimmed = value.trim();
    if (trimmed.length === 0) return;
    params.append(key, trimmed);
  };
  append('search', filters.search);
  append('department', filters.department);
  append('batch', filters.batch);
  append('gender', filters.gender);
  const query = params.toString();
  const path = `/courses/${encodeURIComponent(courseId)}/enrollments${query ? `?${query}` : ''}`;
  const raw = await apiGet(path, token);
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

export async function fetchEnrollmentCandidates(
  courseId: string,
  token: string,
  filters: EnrollmentCandidateFilterParams = {},
): Promise<EnrollmentCandidates> {
  const params = new URLSearchParams();
  const append = (key: string, value?: string | number) => {
    if (value === undefined || value === null) return;
    const trimmed = String(value).trim();
    if (trimmed.length === 0) return;
    params.append(key, trimmed);
  };
  append('search', filters.search);
  append('department', filters.department);
  append('batch', filters.batch);
  append('gender', filters.gender);
  append('limit', filters.limit);
  const query = params.toString();
  const path = `/courses/${encodeURIComponent(courseId)}/enrollment-candidates${query ? `?${query}` : ''}`;
  const raw = await apiGet(path, token);
  return parseOrThrow(enrollmentCandidatesSchema, raw, 'enrollmentCandidates');
}
