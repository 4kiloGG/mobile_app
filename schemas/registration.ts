import { z } from 'zod';

export const STUDENT_EMAIL_ERROR = 'Use your AAU student email, like name.ugr-1234-16@aau.edu.et';

// The address AAU gives a student, built from the name and the ID number UGR/1234/16.
// Same rule as is_student_email in the backend.
const STUDENT_EMAIL = /^[a-z][a-z0-9._'-]*\.ugr-[0-9]{3,5}-[0-9]{2}@aau\.edu\.et$/;

export function isStudentEmail(email: string): boolean {
  return STUDENT_EMAIL.test(email.trim().toLowerCase());
}

export const registrationSchema = z.object({
  first_name: z.string().min(1, 'First name required'),
  last_name: z.string().min(1, 'Last name required'),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Invalid email')
    .refine(isStudentEmail, STUDENT_EMAIL_ERROR),
  password: z.string().min(6, 'Min 6 characters'),
  batch_year: z.number().int().min(1990).max(2200).optional(),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
