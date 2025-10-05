import { apiGet, apiPost } from './api/client';

// Types (could be elevated to schemas/with Zod later)
export interface MyCourseSummary { course_id: string; code: string; title: string; status: string; completed_at?: string | null }
export interface MyCoursesResponse { items: MyCourseSummary[] }

export interface CourseRecording { id: string; course_id: string; title: string; session_date?: string | null; audio_url: string; cover_image_url?: string | null; duration_sec?: number | null; created_at: string }
export interface CourseRecordingsListResponse { items: CourseRecording[] }

export interface RecordingComment { id: string; recording_id: string; student_id: string; body: string; sentiment: string; created_at: string; parent_id?: string | null; reply_count?: number }
export interface RecordingCommentsListResponse { items: RecordingComment[]; next_cursor?: string | null }

export async function getMyCourses(token: string) {
  return apiGet<MyCoursesResponse>('/courses/my', token);
}

export async function getCourseRecordings(token: string, courseId: string) {
  return apiGet<CourseRecordingsListResponse>(`/courses/${encodeURIComponent(courseId)}/recordings`, token);
}

export interface CreateRecordingPayload { title: string; session_date?: string; audio_url: string; cover_image_url?: string; duration_sec?: number }
export async function createRecording(token: string, courseId: string, payload: CreateRecordingPayload) {
  return apiPost(`/courses/${encodeURIComponent(courseId)}/recordings`, payload, token);
}

export async function listRecordingComments(token: string, recordingId: string, cursor?: string, limit = 50, parentId?: string): Promise<RecordingCommentsListResponse> {
  const q: string[] = [];
  if (cursor) q.push(`cursor=${encodeURIComponent(cursor)}`);
  if (limit) q.push(`limit=${limit}`);
  if (typeof parentId === 'string') q.push(`parent_id=${encodeURIComponent(parentId)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  const data: any = await apiGet<any>(`/courses/recordings/${encodeURIComponent(recordingId)}/comments${qs}`, token);
  if (Array.isArray(data)) {
    return { items: data, next_cursor: null };
  }
  if (data && typeof data === 'object') {
    const items = Array.isArray(data.items) ? data.items : (Array.isArray(data.comments) ? data.comments : []);
    const next = data.next_cursor ?? data.cursor ?? null;
    return { items, next_cursor: next };
  }
  return { items: [], next_cursor: null };
}

export async function createRecordingComment(token: string, recordingId: string, payload: { body: string; sentiment?: string; parent_id?: string }) {
  return apiPost(`/courses/recordings/${encodeURIComponent(recordingId)}/comments`, payload, token);
}

export async function uploadCourseMedia(token: string, file: { uri: string; name: string; type: string }, courseId?: string) {
  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  const entity = 'course';
  const params = new URLSearchParams();
  params.append('entity', entity);
  if (courseId) params.append('entity_id', courseId);
  return fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/media/upload?${params.toString()}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${token}` },
    body: form,
  }).then(async r => {
    if (!r.ok) { const t = await r.text(); throw new Error(t || 'Upload failed'); }
    return r.json();
  });
}

export async function getRecording(token: string, recordingId: string) {
  return apiGet<{ recording: CourseRecording }>(`/courses/recordings/${encodeURIComponent(recordingId)}`, token);
}

export async function enrollStudents(token: string, courseId: string, studentIds: string[], completed?: boolean) {
  return apiPost(`/courses/${encodeURIComponent(courseId)}/enrollments`, { student_ids: studentIds, completed }, token);
}

export async function createCourse(token: string, payload: { title: string; description?: string; cover_image_url?: string }) {
  return apiPost('/courses/', payload, token); // server auto-generates code
}

export async function updateCourse(token: string, courseId: string, payload: { title?: string; description?: string; status?: string; cover_image_url?: string }) {
  return apiPost(`/courses/${encodeURIComponent(courseId)}`, payload, token); // Using POST (API uses PATCH) -> adjust client when adding generic apiPatch if needed
}

export interface EnrollmentListItem { id: string; student_id: string; completed_at?: string | null; student_name?: string | null; academic_year?: string | null }
export interface EnrollmentListResponse { items: EnrollmentListItem[] }
export async function listEnrollments(token: string, courseId: string) {
  return apiGet<EnrollmentListResponse>(`/courses/${encodeURIComponent(courseId)}/enrollments`, token);
}
