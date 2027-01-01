import { apiPost } from './api/client';
import { AAU_EMAIL_ERROR, isAauEmail, RegistrationInput } from '../schemas/registration';
import { registrationResponseSchema, RegistrationResponse } from '../schemas/auth';

export async function registerStudent(data: RegistrationInput): Promise<RegistrationResponse> {
  const normalizedEmail = data.email.trim().toLowerCase();
  if (!isAauEmail(normalizedEmail)) {
    throw new Error(AAU_EMAIL_ERROR);
  }
  const raw = await apiPost('/registration/student', {
    ...data,
    email: normalizedEmail,
  });
  const parsed = registrationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed registration response');
  }
  return parsed.data;
}
