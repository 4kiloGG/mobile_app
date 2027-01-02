import { z } from 'zod';

export const ACCOUNT_ROLES = ['student', 'qr-moderator', 'course_manager', 'admin'] as const;
export type AccountRole = (typeof ACCOUNT_ROLES)[number];

export const accountChangeSchema = z.object({
  id: z.string(),
  from_role: z.string().nullable().optional(),
  to_role: z.string().nullable().optional(),
  from_status: z.string(),
  to_status: z.string(),
  reason: z.string().nullable().optional(),
  changed_by_name: z.string().nullable().optional(),
  created_at: z.string(),
});
export type AccountChange = z.infer<typeof accountChangeSchema>;

export const adminAccountSchema = z.object({
  student_id: z.string(),
  user_id: z.string(),
  full_name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  member_id: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  role: z.string().nullable().optional(),
  account_status: z.string(),
  is_self: z.boolean(),
  changes: z.array(accountChangeSchema).default([]),
});
export type AdminAccount = z.infer<typeof adminAccountSchema>;
