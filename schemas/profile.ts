import { z } from 'zod';

export const academicYearEnum = z.enum(['freshman', 'sophomore', 'junior', 'senior', 'graduate']);
export const departmentEnum = z.enum(['engineering', 'science', 'arts', 'business', 'law', 'medicine']);
export const genderEnum = z.enum(['male', 'female', 'other']);
export const languageEnum = z.enum(['english', 'amharic', 'oromiffa', 'tigrigna']);

export const batchChangeReasonEnum = z.enum([
  'backfill',
  'initial',
  'self_selected',
  'repeat',
  'admin_correction',
]);

export const batchHistoryEntrySchema = z.object({
  id: z.string(),
  student_id: z.string(),
  from_batch_year: z.number().int().nullable().optional(),
  to_batch_year: z.number().int(),
  joined_on: z.string().nullable().optional(),
  reason: batchChangeReasonEnum,
  changed_by: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  created_at: z.string(),
});

export type BatchHistoryEntry = z.infer<typeof batchHistoryEntrySchema>;

export const profileSchema = z.object({
  id: z.string().optional().nullable(),
  user_id: z.string(),
  member_id: z.string().optional().nullable(),
  first_name: z.string().optional().nullable(),
  last_name: z.string().optional().nullable(),
  email: z.email().optional().nullable(),
  phone: z.string().min(7).optional().nullable(),
  academic_year: z.string().optional().nullable(),
  batch_year: z.number().int().optional().nullable(),
  joined_on: z.string().optional().nullable(),
  year_of_study: z.number().int().optional().nullable(),
  account_verified: z.string().optional().nullable(),
  graduated_at: z.string().optional().nullable(),
  graduated_ec_year: z.number().int().optional().nullable(),
  department: departmentEnum.optional().nullable(),
  role: z.string().optional().nullable(),
  gender: genderEnum.optional().nullable(),
  language: languageEnum.optional().nullable(),
  profile_image_path: z.string().optional().nullable(),
  profile_image_url: z.string().url().optional().nullable(),
  telegram_username: z.string().optional().nullable(),
  telegram_linked: z.boolean().optional(),
});

export type Profile = z.infer<typeof profileSchema>;

export const profileUpdateSchema = z
  .object({
    first_name: z.string().min(1, 'First name required').max(100, 'First name too long').optional(),
    last_name: z.string().min(1, 'Last name required').max(100, 'Last name too long').optional(),
    phone: z.string().min(7, 'Phone too short').regex(/^\+?[0-9\-\s()]{7,20}$/, 'Invalid phone').optional(),
    academic_year: z.string().optional(),
    batch_year: z.number().int().min(1990).max(2200).optional(),
    department: departmentEnum.optional(),
    gender: genderEnum.optional(),
    language: languageEnum.optional(),
    profile_image_path: z.string().min(1, 'Profile photo required').optional(),
    telegram_username: z.string().max(40).optional(),
  })
  .refine(data => Object.keys(data).length > 0, { message: 'No changes provided' });

export const completeProfileSchema = z.object({
  phone: z.string().min(7, 'Phone too short').regex(/^\+?[0-9\-\s()]{7,20}$/, 'Invalid phone'),
  batch_year: z.number({ error: 'Choose your batch year' }).int().min(1990).max(2200),
  academic_year: z.string().optional(),
  department: z.enum(departmentEnum.options, { error: 'Choose your department' }),
  gender: z.enum(genderEnum.options, { error: 'Choose your gender' }),
  language: z.enum(languageEnum.options, { error: 'Choose your language' }),
  profile_image_path: z.string({ error: 'Add a profile photo' }).min(1, 'Add a profile photo'),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
