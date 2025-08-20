import { z } from 'zod';

export const academicYearEnum = z.enum(['freshman','sophomore','junior','senior','graduate']);
export const departmentEnum = z.enum(['engineering','science','arts','business','law','medicine']);

export const profileSchema = z.object({
  id: z.number().optional(),
  user_id: z.string(),
  email: z.email().optional().nullable(),
  phone: z.string().min(7).optional().nullable(),
  academic_year: academicYearEnum.optional().nullable(),
  department: departmentEnum.optional().nullable(),
  role: z.string().optional().nullable(),
});

export type Profile = z.infer<typeof profileSchema>;

export const profileUpdateSchema = z.object({
  phone: z.string().min(7,'Phone too short').regex(/^\+?[0-9\-\s()]{7,20}$/,'Invalid phone').optional(),
  academic_year: academicYearEnum.optional(),
  department: departmentEnum.optional(),
}).refine(data => Object.keys(data).length > 0, { message: 'No changes provided' });

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
