import { fetchMyCourses, fetchCourseResources, createCourseResource as requestCreateCourseResource, fetchResource, fetchResourceComments, postResourceComment, fetchAdminCourses, fetchCourseDetail } from './courses/listings';
import { fetchOfferingSchedule, fetchCurrentSessionWindow, fetchOffering, createOffering, updateOffering, fetchCourseOfferings, publishWeek as apiPublishWeek } from './courses/offerings';
import {
  invalidateOfferingBundle,
  invalidateOfferingDetail,
  invalidateOfferingSchedule,
  invalidateAttendanceWindow,
} from './courses/mutations';
import { createCourse as createCourseAdmin, updateCourse as updateCourseAdmin, upsertEnrollments, fetchEnrollments, deleteEnrollment, fetchEnrollmentCandidates } from './courses/admin';
import {
  fetchWeekQuizAdmin,
  createWeekQuiz as apiCreateWeekQuiz,
  updateWeekQuiz as apiUpdateWeekQuiz,
  deleteWeekQuiz as apiDeleteWeekQuiz,
  createQuizQuestion as apiCreateQuizQuestion,
  updateQuizQuestion as apiUpdateQuizQuestion,
  deleteQuizQuestion as apiDeleteQuizQuestion,
  fetchWeekQuizLearner,
  submitWeekQuizAttempt as apiSubmitWeekQuizAttempt,
  listQuizAttempts as apiListQuizAttempts,
} from './courses/quizzes';
import type { EnrollmentFilterParams, EnrollmentCandidateFilterParams } from './courses/admin';
import type {
  AdminCoursesList,
  Course,
  CourseSummary,
  CourseDetailResponse,
  CourseOfferingDetail,
  CourseResource,
  CourseResourcesList,
  CreateCoursePayload,
  CreateCourseResponse,
  CreateOfferingPayload,
  CreateResourcePayload,
  CreateResourceResponse,
  DeleteEnrollmentResponse,
  EnrollmentList,
  EnrollmentCandidates,
  MyCoursesResponse,
  ResourceCommentsList,
  ResourceDetail,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpdateOfferingPayload,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
  AttendanceWindowStatus,
  CourseCurriculumResponse,
  CourseWeekWithSessions,
  CourseWeekQuiz,
  CourseWeekQuizSummary,
  QuizQuestion,
  QuizQuestionAdminResponse,
  QuizQuestionCreateRequest,
  QuizQuestionUpdateRequest,
  QuizAttemptSubmitRequest,
  QuizAttemptSummary,
  QuizAttemptListResponse,
  SessionResource,
  SessionWithChapter,
  EnrollmentCandidate,
  WeekQuizCreateRequest,
  WeekQuizUpdateRequest,
  WeekQuizLearnerResponse,
} from '@/schemas/courses';
import type { CourseWeekDetail } from '@/schemas/courses';

export async function getMyCourses(token: string): Promise<MyCoursesResponse> {
  return fetchMyCourses(token);
}

export async function getAdminCourses(token: string): Promise<AdminCoursesList> {
  return fetchAdminCourses(token);
}

export async function getCourseDetail(courseId: string, token: string): Promise<CourseDetailResponse> {
  return fetchCourseDetail(courseId, token);
}

export async function getCourseResources(token: string, courseId: string): Promise<CourseResourcesList> {
  return fetchCourseResources(courseId, token);
}

export async function createCourseResource(
  token: string,
  courseId: string,
  payload: CreateResourcePayload,
): Promise<CreateResourceResponse> {
  return requestCreateCourseResource(courseId, payload, token);
}

export async function listResourceComments(
  token: string,
  resourceId: string,
  cursor?: string,
  limit = 50,
  parentId?: string,
): Promise<ResourceCommentsList> {
  return fetchResourceComments(resourceId, token, {
    cursor,
    limit,
    parent_id: parentId,
  });
}

export async function createResourceComment(
  token: string,
  resourceId: string,
  payload: { body: string; sentiment?: string; parent_id?: string },
) {
  return postResourceComment(resourceId, { body: payload.body, sentiment: payload.sentiment ?? 'neutral', parent_id: payload.parent_id }, token);
}

export async function getResource(token: string, resourceId: string): Promise<ResourceDetail> {
  return fetchResource(resourceId, token);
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

export async function listEnrollments(
  token: string,
  courseId: string,
  filters: EnrollmentFilterParams = {},
): Promise<EnrollmentList> {
  return fetchEnrollments(courseId, token, filters);
}

export async function listEnrollmentCandidates(
  token: string,
  courseId: string,
  filters: EnrollmentCandidateFilterParams = {},
): Promise<EnrollmentCandidates> {
  return fetchEnrollmentCandidates(courseId, token, filters);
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

export async function getCourseOfferings(courseId: string, token: string): Promise<CourseOfferingDetail[]> {
  return fetchCourseOfferings(courseId, token);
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

export async function setWeekPublish(token: string, weekId: string, publish: boolean): Promise<CourseWeekDetail> {
  const updated = await apiPublishWeek(weekId, publish, token);
  try {
    if ((updated as any).offering_id) {
      invalidateOfferingSchedule((updated as any).offering_id);
    }
  } catch {}
  return updated;
}

export async function getWeekQuizAdmin(token: string, weekId: string): Promise<QuizQuestionAdminResponse> {
  return fetchWeekQuizAdmin(weekId, token);
}

export async function createWeekQuiz(
  token: string,
  weekId: string,
  payload: WeekQuizCreateRequest,
): Promise<QuizQuestionAdminResponse> {
  return apiCreateWeekQuiz(weekId, payload, token);
}

export async function updateWeekQuiz(
  token: string,
  quizId: string,
  payload: WeekQuizUpdateRequest,
): Promise<QuizQuestionAdminResponse> {
  return apiUpdateWeekQuiz(quizId, payload, token);
}

export async function deleteWeekQuiz(token: string, weekId: string): Promise<void> {
  await apiDeleteWeekQuiz(weekId, token);
}

export async function createQuizQuestion(
  token: string,
  quizId: string,
  payload: QuizQuestionCreateRequest,
): Promise<QuizQuestion> {
  return apiCreateQuizQuestion(quizId, payload, token);
}

export async function updateQuizQuestion(
  token: string,
  questionId: string,
  payload: QuizQuestionUpdateRequest,
): Promise<QuizQuestion> {
  return apiUpdateQuizQuestion(questionId, payload, token);
}

export async function deleteQuizQuestion(token: string, questionId: string): Promise<void> {
  await apiDeleteQuizQuestion(questionId, token);
}

export async function getWeekQuizLearner(token: string, weekId: string): Promise<WeekQuizLearnerResponse> {
  return fetchWeekQuizLearner(weekId, token);
}

export async function submitWeekQuizAttempt(
  token: string,
  quizId: string,
  payload: QuizAttemptSubmitRequest,
): Promise<QuizAttemptSummary> {
  return apiSubmitWeekQuizAttempt(quizId, payload, token);
}

export async function listWeekQuizAttempts(
  token: string,
  quizId: string,
): Promise<QuizAttemptListResponse> {
  return apiListQuizAttempts(quizId, token);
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
  CourseResourcesList,
  CourseResource,
  CreateCoursePayload,
  CreateCourseResponse,
  CreateOfferingPayload,
  CreateResourcePayload,
  CreateResourceResponse,
  DeleteEnrollmentResponse,
  EnrollmentList,
  MyCoursesResponse,
  ResourceCommentsList,
  ResourceDetail,
  UpdateCoursePayload,
  UpdateCourseResponse,
  UpdateOfferingPayload,
  UpsertEnrollmentPayload,
  UpsertEnrollmentResponse,
  AttendanceWindowStatus,
  CourseCurriculumResponse,
  CourseWeekWithSessions,
  CourseWeekQuiz,
  CourseWeekQuizSummary,
  QuizQuestion,
  QuizQuestionAdminResponse,
  QuizQuestionCreateRequest,
  QuizQuestionUpdateRequest,
  QuizAttemptSubmitRequest,
  QuizAttemptSummary,
  QuizAttemptListResponse,
  SessionResource,
  SessionWithChapter,
  EnrollmentFilterParams,
  EnrollmentCandidate,
  EnrollmentCandidates,
  EnrollmentCandidateFilterParams,
  WeekQuizCreateRequest,
  WeekQuizUpdateRequest,
  WeekQuizLearnerResponse,
};

export type MyCourseSummary = CourseSummary;

export {
  invalidateOfferingBundle,
  invalidateOfferingDetail,
  invalidateOfferingSchedule,
  invalidateAttendanceWindow,
};
