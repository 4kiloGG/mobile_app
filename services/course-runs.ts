import { apiGet, apiPost, apiRequest } from './api/client';
import {
  CourseRegistration,
  CourseRegistrationRequestItem,
  CourseRegistrationRequestListResponse,
  CourseRun,
  CourseRunDispatchResponse,
  DispatchChannel,
  DispatchMode,
  OpenCourseRun,
  RegistrationQr,
  RegistrationRequestStatus,
  RespondRegistrationRequestResponse,
  courseRegistrationRequestListResponseSchema,
  courseRegistrationSchema,
  courseRunDispatchResponseSchema,
  courseRunListResponseSchema,
  courseRunSchema,
  openCourseRunListResponseSchema,
  registrationQrSchema,
  respondRegistrationRequestResponseSchema,
} from '@/schemas/course-runs';

export async function listCourseRuns(token: string, courseId: string): Promise<CourseRun[]> {
  const raw = await apiGet(`/courses/${encodeURIComponent(courseId)}/runs`, token);
  const parsed = courseRunListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed course runs response');
  return parsed.data.items;
}

export async function createCourseRun(
  token: string,
  courseId: string,
  payload: {
    ec_year?: number;
    batch_year?: number | null;
    semester_id?: string | null;
    spans_full_year?: boolean;
    starts_on?: string | null;
    ends_on?: string | null;
  }
): Promise<CourseRun> {
  const raw = await apiPost(`/courses/${encodeURIComponent(courseId)}/runs`, payload, token);
  const parsed = courseRunSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed course run response');
  return parsed.data;
}

export async function updateCourseRun(
  token: string,
  runId: string,
  payload: {
    status?: 'open' | 'closed' | 'completed';
    starts_on?: string;
    ends_on?: string;
    extended_until?: string;
  }
): Promise<CourseRun> {
  const raw = await apiRequest(`/course-runs/${encodeURIComponent(runId)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
  const parsed = courseRunSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed course run response');
  return parsed.data;
}

export async function dispatchCourseRun(
  token: string,
  runId: string,
  payload: {
    mode: DispatchMode;
    student_ids?: string[];
    channels?: DispatchChannel[];
    note?: string;
  }
): Promise<CourseRunDispatchResponse> {
  const raw = await apiPost(`/course-runs/${encodeURIComponent(runId)}/dispatch`, payload, token);
  const parsed = courseRunDispatchResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed dispatch response');
  return parsed.data;
}

export async function listRunRegistrationRequests(
  token: string,
  runId: string,
  status?: RegistrationRequestStatus
): Promise<CourseRegistrationRequestListResponse> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const raw = await apiGet(`/course-runs/${encodeURIComponent(runId)}/registration-requests${qs}`, token);
  const parsed = courseRegistrationRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed registration requests response');
  return parsed.data;
}

export async function listMyRegistrationRequests(
  token: string,
  status?: RegistrationRequestStatus
): Promise<CourseRegistrationRequestItem[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  const raw = await apiGet(`/course-runs/registration-requests/me${qs}`, token);
  const parsed = courseRegistrationRequestListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed registration requests response');
  return parsed.data.items;
}

export async function respondToRegistrationRequest(
  token: string,
  requestId: string,
  decision: 'accept' | 'decline'
): Promise<RespondRegistrationRequestResponse> {
  const raw = await apiPost(
    `/course-runs/registration-requests/${encodeURIComponent(requestId)}/respond`,
    { decision },
    token
  );
  const parsed = respondRegistrationRequestResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed respond registration request response');
  return parsed.data;
}

/** Runs open for registration, with whether this student can register and already has. */
export async function listOpenCourseRuns(token: string): Promise<OpenCourseRun[]> {
  const raw = await apiGet('/course-runs/open', token);
  const parsed = openCourseRunListResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed open course runs response');
  return parsed.data.items;
}

/** Register the signed-in student. Registering twice succeeds, with `already_registered` set. */
export async function registerForCourseRun(
  token: string,
  target: { run_id: string } | { qr_code: string }
): Promise<CourseRegistration> {
  const raw = await apiPost('/course-runs/registrations', target, token);
  const parsed = courseRegistrationSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed course registration response');
  return parsed.data;
}

export async function getRegistrationQr(token: string, runId: string): Promise<RegistrationQr> {
  const raw = await apiGet(`/course-runs/${encodeURIComponent(runId)}/registration-qr`, token);
  const parsed = registrationQrSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed registration QR response');
  return parsed.data;
}
