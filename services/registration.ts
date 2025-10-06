import { apiPost } from './api/client';
import { RegistrationInput } from '../schemas/registration';
import { registrationResponseSchema, RegistrationResponse } from '../schemas/auth';

export async function registerStudent(data: RegistrationInput): Promise<RegistrationResponse> {
  const raw = await apiPost('/registration/student', data);
  const parsed = registrationResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed registration response');
  }
  return parsed.data;
}
