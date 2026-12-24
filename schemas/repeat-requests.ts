import { z } from 'zod';

export const repeatRequestStatusEnum = z.enum([
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const repeatRequestItemSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  member_id: z.string().nullable().optional(),
  student_name: z.string().nullable().optional(),
  from_batch_year: z.number().int(),
  to_batch_year: z.number().int(),
  reason: z.string().nullable().optional(),
  status: repeatRequestStatusEnum,
  decision_note: z.string().nullable().optional(),
  decided_by: z.string().nullable().optional(),
  decided_at: z.string().nullable().optional(),
  created_at: z.string(),
});

export const repeatRequestListResponseSchema = z.object({
  items: z.array(repeatRequestItemSchema),
});

export const decideRepeatRequestResponseSchema = z.object({
  request: repeatRequestItemSchema,
  batch_year: z.number().int().nullable().optional(),
  joined_on: z.string().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
});

export type RepeatRequestStatus = z.infer<typeof repeatRequestStatusEnum>;
export type RepeatRequestItem = z.infer<typeof repeatRequestItemSchema>;
export type DecideRepeatRequestResponse = z.infer<typeof decideRepeatRequestResponseSchema>;
