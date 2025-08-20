import { apiPost } from './api/client';
import { RegistrationInput } from '../schemas/registration';

export async function registerStudent(data: RegistrationInput) {
  return apiPost('/registration/student', data);
}
