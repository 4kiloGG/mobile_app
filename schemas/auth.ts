import { z } from 'zod';

export const loginSchema = z.object({
  email: z.email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const loginResponseSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional().default(''),
  token_type: z.string().optional(),
  user_id: z.string(),
  role: z.string().optional(),
  profile_complete: z.boolean().optional().default(false),
});

export type LoginResponse = z.infer<typeof loginResponseSchema>;
