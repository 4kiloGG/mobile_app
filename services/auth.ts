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

export async function refresh(refresh_token: string): Promise<LoginResponse> {
  const raw = await apiPost('/auth/refresh', { refresh_token });
  const parsed = loginResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed refresh response');
  return parsed.data;
}
