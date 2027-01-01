import { z } from 'zod';

import { courseOfferingDetailSchema, courseSchema } from './course';
import { courseCurriculumResponseSchema } from './curriculum';

export const createCoursePayloadSchema = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  cover_image_url: z.string().url().nullable().optional(),
});

export const updateCoursePayloadSchema = createCoursePayloadSchema.partial().extend({
  status: z.string().optional(),
});

export const createCourseResponseSchema = z.object({
  course: courseSchema,
});

export const updateCourseResponseSchema = createCourseResponseSchema;

export const upsertEnrollmentPayloadSchema = z.object({
  student_ids: z.array(z.string()).min(1),
  completed: z.boolean().optional(),
});

export const upsertEnrollmentResponseSchema = z.object({
  added: z.number().int().nonnegative().default(0),
  already: z.number().int().nonnegative().default(0),
  marked_completed: z.number().int().nonnegative().default(0),
});

export const deleteEnrollmentResponseSchema = z.object({
  deleted: z.boolean(),
  enrollment_id: z.string(),
});

export const offeringMutationBaseSchema = courseOfferingDetailSchema.pick({
  course_id: true,
  label: true,
  cohort: true,
  meeting_day: true,
  meeting_time: true,
  timezone: true,
  attendance_window_minutes: true,
  release_offset_minutes: true,
});

export const createOfferingPayloadSchema = offeringMutationBaseSchema.extend({
  // Left out, the backend uses the course's current run.
  run_id: z.string().optional(),
});

export const updateOfferingPayloadSchema = offeringMutationBaseSchema.partial();

export const saveOfferingResponseSchema = z.object({
  offering: courseOfferingDetailSchema,
});

export const curriculumResponseSchema = courseCurriculumResponseSchema;

export type CreateCoursePayload = z.infer<typeof createCoursePayloadSchema>;
export type UpdateCoursePayload = z.infer<typeof updateCoursePayloadSchema>;
export type CreateCourseResponse = z.infer<typeof createCourseResponseSchema>;
export type UpdateCourseResponse = z.infer<typeof updateCourseResponseSchema>;
export type UpsertEnrollmentPayload = z.infer<typeof upsertEnrollmentPayloadSchema>;
export type UpsertEnrollmentResponse = z.infer<typeof upsertEnrollmentResponseSchema>;
export type DeleteEnrollmentResponse = z.infer<typeof deleteEnrollmentResponseSchema>;
export type CreateOfferingPayload = z.infer<typeof createOfferingPayloadSchema>;
export type UpdateOfferingPayload = z.infer<typeof updateOfferingPayloadSchema>;
export type SaveOfferingResponse = z.infer<typeof saveOfferingResponseSchema>;
