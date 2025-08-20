import { apiPost } from './api/client';
import { LoginInput, loginResponseSchema, LoginResponse } from '../schemas/auth';

export async function login(data: LoginInput): Promise<LoginResponse> {
  const raw = await apiPost('/auth/login', data);
  const parsed = loginResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed login response');
  }
  return parsed.data;
}
