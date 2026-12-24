import { z } from 'zod';
import { batchHistoryEntrySchema } from './profile';

export const graduationSettingsSchema = z.object({
  program_length_years: z.number().int(),
});
export type GraduationSettings = z.infer<typeof graduationSettingsSchema>;

export const graduationCandidateSchema = z.object({
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  user_id: z.string().nullable().optional(),
  full_name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  account_status: z.string(),
});
export type GraduationCandidate = z.infer<typeof graduationCandidateSchema>;

export const graduationEligibleResponseSchema = z.object({
  ec_year: z.number().int(),
  program_length_years: z.number().int(),
  items: z.array(graduationCandidateSchema),
});
export type GraduationEligibleResponse = z.infer<typeof graduationEligibleResponseSchema>;

export const graduationRunResponseSchema = z.object({
  ec_year: z.number().int(),
  graduated_count: z.number().int(),
  graduated_student_ids: z.array(z.string()),
  skipped_student_ids: z.array(z.string()),
});
export type GraduationRunResponse = z.infer<typeof graduationRunResponseSchema>;

export const studentGraduationResponseSchema = z.object({
  student_id: z.string(),
  account_status: z.string(),
  graduated_at: z.string().nullable().optional(),
  graduated_ec_year: z.number().int().nullable().optional(),
});
export type StudentGraduationResponse = z.infer<typeof studentGraduationResponseSchema>;

export const yearlyWrapCourseSchema = z.object({
  course_id: z.string(),
  run_id: z.string(),
  title: z.string().nullable().optional(),
  completed_at: z.string().nullable().optional(),
  sessions_present: z.number().int(),
  sessions_held: z.number().int(),
});

export const yearlyWrapEventSchema = z.object({
  event_id: z.string(),
  title: z.string().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  timestamp: z.string(),
});

export const yearlyWrapYearSchema = z.object({
  ec_year: z.number().int(),
  courses_taken: z.number().int(),
  courses_completed: z.number().int(),
  course_sessions_present: z.number().int(),
  course_sessions_held: z.number().int(),
  events_attended: z.number().int(),
  courses: z.array(yearlyWrapCourseSchema),
  events: z.array(yearlyWrapEventSchema),
});

export const yearlyWrapFamilySchema = z.object({
  family_id: z.string(),
  code: z.string().nullable().optional(),
  name: z.string().nullable().optional(),
  role: z.string(),
  joined_at: z.string().nullable().optional(),
  left_at: z.string().nullable().optional(),
});

export const yearlyWrapTotalsSchema = z.object({
  courses_taken: z.number().int(),
  courses_completed: z.number().int(),
  course_sessions_present: z.number().int(),
  events_attended: z.number().int(),
});

export const yearlyWrapResponseSchema = z.object({
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  full_name: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  joined_on: z.string().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  account_status: z.string(),
  graduated_at: z.string().nullable().optional(),
  graduated_ec_year: z.number().int().nullable().optional(),
  available_ec_years: z.array(z.number().int()),
  totals: yearlyWrapTotalsSchema,
  years: z.array(yearlyWrapYearSchema),
  families: z.array(yearlyWrapFamilySchema),
  batch_history: z.array(batchHistoryEntrySchema),
});
export type YearlyWrapResponse = z.infer<typeof yearlyWrapResponseSchema>;
