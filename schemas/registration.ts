import { z } from 'zod';

export const registrationSchema = z.object({
  first_name: z.string().min(1, 'First name required'),
  last_name: z.string().min(1, 'Last name required'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
  batch_year: z.number().int().min(1990).max(2200).optional(),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
