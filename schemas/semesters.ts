import { z } from 'zod';

export const semesterSchema = z.object({
  id: z.string(),
  ec_year: z.number().int(),
  semester_number: z.number().int(),
  name: z.string().nullable().optional(),
  starts_on: z.string(),
  ends_on: z.string(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type Semester = z.infer<typeof semesterSchema>;

export const semesterListResponseSchema = z.object({
  items: z.array(semesterSchema),
});

export const autoCompleteRunsResponseSchema = z.object({
  completed_count: z.number().int(),
  completed_run_ids: z.array(z.string()),
});
export type AutoCompleteRunsResponse = z.infer<typeof autoCompleteRunsResponseSchema>;
