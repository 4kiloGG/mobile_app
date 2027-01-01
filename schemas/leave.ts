import { z } from 'zod';

export const leaveRequestSchema = z.object({
  id: z.string(),
  family_id: z.string(),
  member_id: z.string(),
  student_id: z.string(),
  student_name: z.string().nullish(),
  student_member_id: z.string().nullish(),
  family_name: z.string().nullish(),
  requested_by: z.string(),
  requested_at: z.string().datetime({ offset: true }),
  description: z.string().optional().nullable(),
  father_approved: z.boolean().default(false),
  mother_approved: z.boolean().default(false),
  father_answered_at: z.string().datetime({ offset: true }).nullish(),
  mother_answered_at: z.string().datetime({ offset: true }).nullish(),
  admin_approved: z.boolean().default(false),
  resolved_at: z.string().datetime({ offset: true }).optional().nullable(),
  cancelled_at: z.string().datetime({ offset: true }).optional().nullable(),
  warnings: z.array(z.string()).default([]),
});
export type LeaveRequest = z.infer<typeof leaveRequestSchema>;

export const createLeaveRequestResponseSchema = z.object({
  request: leaveRequestSchema,
});
export type CreateLeaveRequestResponse = z.infer<typeof createLeaveRequestResponseSchema>;

export const leaveRequestsListResponseSchema = z.object({
  items: z.array(leaveRequestSchema),
});
export type LeaveRequestsListResponse = z.infer<typeof leaveRequestsListResponseSchema>;

export const leaderApproveLeaveRequestRequestSchema = z.object({
  approve: z.boolean().default(true),
});
export type LeaderApproveLeaveRequestRequest = z.infer<typeof leaderApproveLeaveRequestRequestSchema>;

export const leaderApproveLeaveRequestResponseSchema = z.object({
  request: leaveRequestSchema,
});
export type LeaderApproveLeaveRequestResponse = z.infer<typeof leaderApproveLeaveRequestResponseSchema>;

export const adminDecideLeaveRequestRequestSchema = z.object({
  father_approved: z.boolean().optional(),
  mother_approved: z.boolean().optional(),
  admin_approved: z.boolean().optional(),
});
export type AdminDecideLeaveRequestRequest = z.infer<typeof adminDecideLeaveRequestRequestSchema>;

export const adminDecideLeaveRequestResponseSchema = z.object({
  request: leaveRequestSchema,
});
export type AdminDecideLeaveRequestResponse = z.infer<typeof adminDecideLeaveRequestResponseSchema>;
