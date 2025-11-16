import { z } from 'zod';

export const academicYearEnum = z.enum(['freshman', 'sophomore', 'junior', 'senior', 'graduate']);
export const departmentEnum = z.enum(['engineering', 'science', 'arts', 'business', 'law', 'medicine']);
export const genderEnum = z.enum(['male', 'female', 'other']);
export const languageEnum = z.enum(['english', 'amharic', 'oromiffa', 'tigrigna']);

export const profileSchema = z.object({
  id: z.string().optional().nullable(),
  user_id: z.string(),
  first_name: z.string().optional().nullable(),
  last_name: z.string().optional().nullable(),
  email: z.email().optional().nullable(),
  phone: z.string().min(7).optional().nullable(),
  academic_year: academicYearEnum.optional().nullable(),
  department: departmentEnum.optional().nullable(),
  role: z.string().optional().nullable(),
  gender: genderEnum.optional().nullable(),
  language: languageEnum.optional().nullable(),
  profile_image_path: z.string().optional().nullable(),
  profile_image_url: z.string().url().optional().nullable(),
});

export type Profile = z.infer<typeof profileSchema>;

export const profileUpdateSchema = z.object({
  first_name: z.string().min(1, 'First name required').max(100, 'First name too long').optional(),
  last_name: z.string().min(1, 'Last name required').max(100, 'Last name too long').optional(),
  phone: z.string().min(7, 'Phone too short').regex(/^\+?[0-9\-\s()]{7,20}$/, 'Invalid phone').optional(),
  academic_year: academicYearEnum.optional(),
  department: departmentEnum.optional(),
  gender: genderEnum.optional(),
  language: languageEnum.optional(),
  profile_image_path: z.string().min(1, 'Profile photo required').optional(),
}).refine(data => Object.keys(data).length > 0, { message: 'No changes provided' });

export const completeProfileSchema = z.object({
  phone: z.string().min(7, 'Phone too short').regex(/^\+?[0-9\-\s()]{7,20}$/, 'Invalid phone'),
  academic_year: academicYearEnum,
  department: departmentEnum,
  gender: genderEnum,
  language: languageEnum,
  profile_image_path: z.string().min(1, 'Profile photo required'),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
