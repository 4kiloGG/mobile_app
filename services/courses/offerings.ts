import { z } from 'zod';

import { apiGet, apiPost } from '../api/client';
import {
  courseCurriculumResponseSchema,
  attendanceWindowStatusSchema,
  courseOfferingDetailSchema,
  createOfferingPayloadSchema,
  saveOfferingResponseSchema,
  updateOfferingPayloadSchema,
} from '@/schemas/courses';
import type {
  AttendanceWindowStatus,
  CourseCurriculumResponse,
  CourseOfferingDetail,
  CreateOfferingPayload,
  SaveOfferingResponse,
  UpdateOfferingPayload,
} from '@/schemas/courses';

const courseOfferingsListSchema = z.array(courseOfferingDetailSchema);
function parseOrThrow<T>(schema: z.ZodType<T>, payload: unknown, context: string): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    console.error(`[courses] Failed to parse ${context}`, parsed.error);
    throw new Error(`Invalid ${context} response`);

  }
  return parsed.data;
}

export async function fetchOfferingSchedule(offeringId: string, token: string): Promise<CourseCurriculumResponse> {
  const raw = await apiGet(`/courses/offerings/${encodeURIComponent(offeringId)}/curriculum`, token);
  return parseOrThrow(courseCurriculumResponseSchema, raw, 'offeringSchedule');
}

export async function fetchCurrentSessionWindow(offeringId: string, token: string): Promise<AttendanceWindowStatus> {
  const raw = await apiGet(`/courses/offerings/${encodeURIComponent(offeringId)}/sessions/current`, token);
  return parseOrThrow(attendanceWindowStatusSchema, raw, 'currentSessionWindow');
}

export async function createOffering(payload: CreateOfferingPayload, token: string): Promise<SaveOfferingResponse> {
  const body = createOfferingPayloadSchema.parse(payload);
  const raw = await apiPost('/courses/offerings', body, token);
  return parseOrThrow(saveOfferingResponseSchema, raw, 'createOffering');
}

export async function updateOffering(
  offeringId: string,
  payload: UpdateOfferingPayload,
  token: string,
): Promise<SaveOfferingResponse> {
  const body = updateOfferingPayloadSchema.parse(payload);
  const raw = await apiPost(`/courses/offerings/${encodeURIComponent(offeringId)}`, body, token);
  return parseOrThrow(saveOfferingResponseSchema, raw, 'updateOffering');
}


export async function fetchCourseOfferings(courseId: string, token: string): Promise<CourseOfferingDetail[]> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/offerings`, token);
  return parseOrThrow(courseOfferingsListSchema, raw, 'courseOfferingsList');
}
export async function fetchOffering(offeringId: string, token: string): Promise<CourseOfferingDetail> {
  const raw = await apiGet(`/courses/offerings/${encodeURIComponent(offeringId)}`, token);
  return parseOrThrow(courseOfferingDetailSchema, raw?.offering ?? raw, 'offeringDetail');
}
