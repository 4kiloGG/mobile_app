import { z } from 'zod';

export const scorecardRunItemSchema = z.object({
  run_id: z.string(),
  course_id: z.string(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  status: z.string(),
  completed_at: z.string().nullable().optional(),
  present_count: z.number().int(),
  week_count: z.number().int(),
  attendance_rate_pct: z.number().nullable().optional(),
});

export const scorecardCourseSummarySchema = z.object({
  courses_registered: z.number().int(),
  courses_completed: z.number().int(),
  sessions_present: z.number().int(),
  sessions_held: z.number().int(),
  attendance_rate_pct: z.number().nullable().optional(),
  runs: z.array(scorecardRunItemSchema),
});

export const scorecardEventItemSchema = z.object({
  event_id: z.string(),
  title: z.string().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  timestamp: z.string(),
  method: z.string(),
});

export const scorecardEventSummarySchema = z.object({
  events_attended: z.number().int(),
  events_held: z.number().int(),
  attendance_rate_pct: z.number().nullable().optional(),
  events: z.array(scorecardEventItemSchema),
});

export const studentScorecardSchema = z.object({
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  full_name: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  account_status: z.string(),
  ec_year: z.number().int().nullable().optional(),
  available_ec_years: z.array(z.number().int()),
  course_attendance: scorecardCourseSummarySchema,
  event_attendance: scorecardEventSummarySchema,
});
export type StudentScorecard = z.infer<typeof studentScorecardSchema>;

export const runWeekTurnoutSchema = z.object({
  week_number: z.number().int(),
  title: z.string().nullable().optional(),
  present_count: z.number().int(),
  registered_count: z.number().int(),
  attendance_rate_pct: z.number().nullable().optional(),
});

export const runStudentAttendanceSchema = z.object({
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  student_name: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  present_count: z.number().int(),
  held_count: z.number().int(),
  attendance_rate_pct: z.number().nullable().optional(),
});

export const runAttendanceAnalyticsSchema = z.object({
  run_id: z.string(),
  course_id: z.string(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  status: z.string(),
  registered_count: z.number().int(),
  held_weeks: z.number().int(),
  total_checkins: z.number().int(),
  average_attendance_rate_pct: z.number().nullable().optional(),
  weeks: z.array(runWeekTurnoutSchema),
  students: z.array(runStudentAttendanceSchema),
});
export type RunAttendanceAnalytics = z.infer<typeof runAttendanceAnalyticsSchema>;

export const overviewCourseRunItemSchema = z.object({
  run_id: z.string(),
  course_id: z.string(),
  course_title: z.string().nullable().optional(),
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  status: z.string(),
  registered_count: z.number().int(),
  held_weeks: z.number().int(),
  total_checkins: z.number().int(),
  average_attendance_rate_pct: z.number().nullable().optional(),
});

export const overviewEventItemSchema = z.object({
  event_id: z.string(),
  title: z.string().nullable().optional(),
  event_type_id: z.string().nullable().optional(),
  event_type_name: z.string().nullable().optional(),
  starts_at: z.string().nullable().optional(),
  attendee_count: z.number().int(),
});

export const attendanceOverviewSchema = z.object({
  ec_year: z.number().int(),
  batch_year: z.number().int().nullable().optional(),
  active_student_count: z.number().int(),
  course_totals: z.object({
    total_runs: z.number().int(),
    total_registrations: z.number().int(),
    total_held_weeks: z.number().int(),
    total_checkins: z.number().int(),
  }),
  event_totals: z.object({
    total_events: z.number().int(),
    total_checkins: z.number().int(),
  }),
  course_runs: z.array(overviewCourseRunItemSchema),
  events: z.array(overviewEventItemSchema),
});
export type AttendanceOverview = z.infer<typeof attendanceOverviewSchema>;
