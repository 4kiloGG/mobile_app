import { apiPost } from './api/client';
import { LoginInput } from '../schemas/auth';

export async function login(data: LoginInput) {
  return apiPost('/auth/login', data);
}
