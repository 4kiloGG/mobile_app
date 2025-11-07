import { fetchMyCourses, fetchCourseRecordings, createCourseRecording, fetchRecording, fetchRecordingComments, postRecordingComment, fetchAdminCourses, fetchCourseDetail } from './courses/listings';
import { fetchOfferingSchedule, fetchCurrentSessionWindow, fetchOffering, createOffering, updateOffering } from './courses/offerings';
import {
  invalidateOfferingBundle,
  invalidateOfferingDetail,
  invalidateOfferingSchedule,
  invalidateAttendanceWindow,
} from './courses/mutations';
import { createCourse as createCourseAdmin, updateCourse as updateCourseAdmin, upsertEnrollments, fetchEnrollments, deleteEnrollment } from './courses/admin';
import type {
  AdminCoursesList,
  Course,
  CourseRecording,
  CourseSummary,
  CourseDetailResponse,
  CourseOfferingDetail,
  CourseRecordingsList,
  CreateCoursePayload,
  CreateCourseResponse,
  CreateOfferingPayload,
  CreateRecordingPayload,
  CreateRecordingResponse,
  DeleteEnrollmentResponse,
  EnrollmentList,
  MyCoursesResponse,
  RecordingCommentsList,
  RecordingDetail,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpdateOfferingPayload,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
  AttendanceWindowStatus,
  CourseCurriculumResponse,
} from '@/schemas/courses';

export async function getMyCourses(token: string): Promise<MyCoursesResponse> {
  return fetchMyCourses(token);
}

export async function getAdminCourses(token: string): Promise<AdminCoursesList> {
  return fetchAdminCourses(token);
}

export async function getCourseDetail(courseId: string, token: string): Promise<CourseDetailResponse> {
  return fetchCourseDetail(courseId, token);
}

export async function getCourseRecordings(token: string, courseId: string): Promise<CourseRecordingsList> {
  return fetchCourseRecordings(courseId, token);
}

export async function createRecording(
  token: string,
  courseId: string,
  payload: CreateRecordingPayload,
): Promise<CreateRecordingResponse> {
  return createCourseRecording(courseId, payload, token);
}

export async function listRecordingComments(
  token: string,
  recordingId: string,
  cursor?: string,
  limit = 50,
  parentId?: string,
): Promise<RecordingCommentsList> {
  return fetchRecordingComments(recordingId, token, {
    cursor,
    limit,
    parent_id: parentId,
  });
}

export async function createRecordingComment(
  token: string,
  recordingId: string,
  payload: { body: string; sentiment?: string; parent_id?: string },
) {
  return postRecordingComment(recordingId, { body: payload.body, sentiment: payload.sentiment ?? 'neutral', parent_id: payload.parent_id }, token);
}

export async function getRecording(token: string, recordingId: string): Promise<RecordingDetail> {
  return fetchRecording(recordingId, token);
}

export async function enrollStudents(
  token: string,
  courseId: string,
  studentIds: string[],
  completed?: boolean,
): Promise<UpsertEnrollmentResponse> {
  const payload: UpsertEnrollmentPayload = { student_ids: studentIds, completed };
  return upsertEnrollments(courseId, payload, token);
}

export async function listEnrollments(token: string, courseId: string): Promise<EnrollmentList> {
  return fetchEnrollments(courseId, token);
}

export async function removeEnrollment(
  token: string,
  courseId: string,
  enrollmentId: string,
): Promise<DeleteEnrollmentResponse> {
  return deleteEnrollment(courseId, enrollmentId, token);
}

export async function createCourse(token: string, payload: CreateCoursePayload): Promise<CreateCourseResponse> {
  return createCourseAdmin(payload, token);
}

export async function updateCourse(
  token: string,
  courseId: string,
  payload: UpdateCoursePayload,
): Promise<UpdateCourseResponse> {
  return updateCourseAdmin(courseId, payload, token);
}

export async function getOffering(offeringId: string, token: string): Promise<CourseOfferingDetail> {
  return fetchOffering(offeringId, token);
}

export async function getOfferingSchedule(offeringId: string, token: string): Promise<CourseCurriculumResponse> {
  return fetchOfferingSchedule(offeringId, token);
}

export async function getCurrentSessionWindow(offeringId: string, token: string): Promise<AttendanceWindowStatus> {
  return fetchCurrentSessionWindow(offeringId, token);
}

export async function createCourseOffering(
  token: string,
  payload: CreateOfferingPayload,
): Promise<CourseOfferingDetail> {
  const { offering } = await createOffering(payload, token);
  if (offering?.id) {
    invalidateOfferingBundle(offering.id);
  }
  return offering;
}

export async function updateCourseOffering(
  token: string,
  offeringId: string,
  payload: UpdateOfferingPayload,
): Promise<CourseOfferingDetail> {
  const { offering } = await updateOffering(offeringId, payload, token);
  if (offering?.id) {
    invalidateOfferingBundle(offering.id);
  }
  return offering;
}

export async function uploadCourseMedia(
  token: string,
  file: { uri: string; name: string; type: string },
  courseId?: string,
) {
  const form = new FormData();
  form.append('file', { uri: file.uri, name: file.name, type: file.type } as any);
  const params = new URLSearchParams();
  params.append('entity', 'course');
  if (courseId) params.append('entity_id', courseId);

  const response = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL}/media/upload?${params.toString()}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Upload failed');
  }

  return response.json();
}

export type {
  AdminCoursesList,
  Course,
  CourseSummary,
  CourseDetailResponse,
  CourseOfferingDetail,
  CourseRecordingsList,
    CourseRecording,
  CreateCoursePayload,
  CreateCourseResponse,
  CreateOfferingPayload,
  CreateRecordingPayload,
  CreateRecordingResponse,
  DeleteEnrollmentResponse,
  EnrollmentList,
  MyCoursesResponse,
  RecordingCommentsList,
  RecordingDetail,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpdateOfferingPayload,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
  AttendanceWindowStatus,
  CourseCurriculumResponse,
};

export type MyCourseSummary = CourseSummary;

export {
  invalidateOfferingBundle,
  invalidateOfferingDetail,
  invalidateOfferingSchedule,
  invalidateAttendanceWindow,
};
