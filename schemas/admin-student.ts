import { z } from 'zod';

export const adminStudentInputSchema = z.object({
  first_name: z.string().trim().min(1, 'First name is required'),
  last_name: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  phone: z.string().trim().optional().or(z.literal('')),
  department: z.string().trim().optional().or(z.literal('')),
  academic_year: z.string().trim().optional().or(z.literal('')),
  batch_year: z.string().trim().optional().or(z.literal('')),
  joined_on: z.string().trim().optional().or(z.literal('')),
}).superRefine((data, ctx) => {
  if (data.batch_year && !/^\d{4}$/.test(data.batch_year)) {
    ctx.addIssue({ code: 'custom', path: ['batch_year'], message: 'Enter a four-digit E.C. year' });
  } else if (data.batch_year && (Number(data.batch_year) < 1990 || Number(data.batch_year) > 2200)) {
    ctx.addIssue({ code: 'custom', path: ['batch_year'], message: 'Year must be between 1990 and 2200' });
  }
  if (data.joined_on && !/^\d{4}-\d{2}-\d{2}$/.test(data.joined_on)) {
    ctx.addIssue({ code: 'custom', path: ['joined_on'], message: 'Use YYYY-MM-DD' });
  }
});

export type AdminStudentFormInput = z.infer<typeof adminStudentInputSchema>;
export type AdminStudentCreatePayload = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone?: string;
  department?: string;
  academic_year?: string;
  batch_year?: number;
  joined_on?: string;
};

export const adminStudentCreateResponseSchema = z.object({
  id: z.string(),
  student_id: z.string(),
  status: z.string(),
});
