import { z } from 'zod';

import { apiGet, apiPost, apiRequest } from '../api/client';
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
import { courseWeekDetailSchema } from '@/schemas/courses';
import type { CourseWeekDetail } from '@/schemas/courses';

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
  const courseId = (body as any).course_id as string;
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/offerings`, body, token);
  // Backend may return the detail directly; normalize to { offering }
  const detail = parseOrThrow(courseOfferingDetailSchema, (raw as any)?.offering ?? raw, 'createOfferingDetail');
  return { offering: detail } as SaveOfferingResponse;
}

export async function updateOffering(
  offeringId: string,
  payload: UpdateOfferingPayload,
  token: string,
): Promise<SaveOfferingResponse> {
  const body = updateOfferingPayloadSchema.parse(payload);
  const raw = await apiRequest(`/courses/offerings/${encodeURIComponent(offeringId)}`, {
    method: 'PATCH',
    body: JSON.stringify(body),
    token,
  });
  const detail = parseOrThrow(courseOfferingDetailSchema, (raw as any)?.offering ?? raw, 'updateOfferingDetail');
  return { offering: detail } as SaveOfferingResponse;
}


/** With `mine`, only the class times of the runs the caller is registered in. */
export async function fetchCourseOfferings(
  courseId: string,
  token: string,
  { mine = false }: { mine?: boolean } = {},
): Promise<CourseOfferingDetail[]> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/offerings${mine ? '?mine=true' : ''}`, token);
  return parseOrThrow(courseOfferingsListSchema, raw, 'courseOfferingsList');
}
export async function fetchOffering(offeringId: string, token: string): Promise<CourseOfferingDetail> {
  const raw = await apiGet(`/courses/offerings/${encodeURIComponent(offeringId)}`, token);
  return parseOrThrow(courseOfferingDetailSchema, raw?.offering ?? raw, 'offeringDetail');
}

export async function publishWeek(weekId: string, publish: boolean, token: string): Promise<CourseWeekDetail> {
  const raw = await apiPost(`/courses/weeks/${encodeURIComponent(weekId)}/publish`, { publish }, token);
  return parseOrThrow(courseWeekDetailSchema, raw, 'publishWeek');
}
