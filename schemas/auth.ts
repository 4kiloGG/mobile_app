import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const passwordResetConfirmSchema = z.object({
  email: z.string().trim().pipe(z.email('Invalid email')),
  code: z.string().transform(v => v.replace(/\s/g, '')).pipe(z.string().regex(/^\d{6,10}$/, 'Enter the code from the email')),
  new_password: z.string().min(6, 'Min 6 characters').max(72, 'Max 72 characters'),
});

export type PasswordResetConfirmInput = z.infer<typeof passwordResetConfirmSchema>;

// Account status enum for approval and graduation lifecycle
export const accountStatusSchema = z.enum(['active', 'pending', 'rejected', 'disabled', 'inactive', 'graduated']);
export type AccountStatus = z.infer<typeof accountStatusSchema>;

export const loginResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional().default(''),
  token_type: z.string().optional(),
  user_id: z.string(),
  role: z.string().optional(),
  profile_complete: z.boolean().optional().default(false),
  account_status: accountStatusSchema.optional().default('active'),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;

// Registration response schema for pending approval
export const registrationResponseSchema = z.object({
  id: z.string(),
  status: z.enum(['pending', 'active']),
  message: z.string(),
});

export type RegistrationResponse = z.infer<typeof registrationResponseSchema>;
