import { z } from 'zod';

export const familyChangeRequestStatusEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const familyChangeRequestItemSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  student_name: z.string().nullable().optional(),
  current_family_id: z.string().nullable().optional(),
  current_family_code: z.string().nullable().optional(),
  current_family_name: z.string().nullable().optional(),
  assigned_family_id: z.string().nullable().optional(),
  assigned_family_code: z.string().nullable().optional(),
  assigned_family_name: z.string().nullable().optional(),
  reason: z.string(),
  status: familyChangeRequestStatusEnum,
  decision_note: z.string().nullable().optional(),
  decided_by: z.string().nullable().optional(),
  decided_at: z.string().nullable().optional(),
  created_at: z.string().nullable().optional(),
  warnings: z.array(z.string()).default([]),
});

export const familyChangeRequestListResponseSchema = z.object({
  items: z.array(familyChangeRequestItemSchema),
});

export type FamilyChangeRequestStatus = z.infer<typeof familyChangeRequestStatusEnum>;
export type FamilyChangeRequestItem = z.infer<typeof familyChangeRequestItemSchema>;
