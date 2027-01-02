import { z } from 'zod';

export const studentSummarySchema = z.object({
  id: z.string(),
  member_id: z.string().nullable().optional(),
  full_name: z.string().nullable().optional(),
  department: z.string().nullable().optional(),
  academic_year: z.string().nullable().optional(),
  batch_year: z.number().int().nullable().optional(),
  joined_on: z.string().nullable().optional(),
  year_of_study: z.number().int().nullable().optional(),
  account_status: z.string().nullable().optional(),
  graduated_ec_year: z.number().int().nullable().optional(),
  role: z.string().nullable().optional(),
});
export type StudentSummary = z.infer<typeof studentSummarySchema>;

export const studentsListResponseSchema = z.object({
  items: z.array(studentSummarySchema),
  next_cursor: z.string().nullable().optional(),
});
export type StudentsListResponse = z.infer<typeof studentsListResponseSchema>;
