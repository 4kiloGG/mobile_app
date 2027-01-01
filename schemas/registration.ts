import { z } from 'zod';

export const AAU_EMAIL_ERROR = 'Please use your AAU email address ending with aau.edu.et';

export function isAauEmail(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const atIndex = normalized.lastIndexOf('@');
  if (atIndex <= 0 || atIndex === normalized.length - 1) return false;
  const domain = normalized.slice(atIndex + 1);
  return domain === 'aau.edu.et' || domain.endsWith('.aau.edu.et');
}

export const registrationSchema = z.object({
  first_name: z.string().min(1, 'First name required'),
  last_name: z.string().min(1, 'Last name required'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Invalid email')
    .refine(isAauEmail, AAU_EMAIL_ERROR),
  password: z.string().min(6, 'Min 6 characters'),
  batch_year: z.number().int().min(1990).max(2200).optional(),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
