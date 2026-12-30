import { z } from 'zod';

export const adminStatsSchema = z.object({
  pending_approvals: z.number().int().nonnegative(),
  draft_blog_posts: z.number().int().nonnegative(),
  events_next_7_days: z.number().int().nonnegative(),
  active_students: z.number().int().nonnegative(),
  family_leave_requests_waiting: z.number().int().nonnegative(),
});

export type AdminStats = z.infer<typeof adminStatsSchema>;
