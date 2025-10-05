import { apiPost, ApiErrorShape } from './api/client';
import { LoginInput, loginResponseSchema, LoginResponse } from '../schemas/auth';

export class PendingApprovalError extends Error {
  constructor(message: string = 'Account is pending approval. Please wait for admin approval.') {
    super(message);
    this.name = 'PendingApprovalError';
  }
}

export async function login(data: LoginInput): Promise<LoginResponse> {
  try {
    const raw = await apiPost('/auth/login', data);
    const parsed = loginResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error('Malformed login response');
    }
    return parsed.data;
  } catch (error: any) {
    // Check if this is a pending approval error (401 with specific message)
    if (error?.status === 401 && error?.message?.includes('pending approval')) {
      throw new PendingApprovalError(error.message);
    }
    throw error;
  }
}

export async function refresh(refresh_token: string): Promise<LoginResponse> {
  const raw = await apiPost('/auth/refresh', { refresh_token });
  const parsed = loginResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed refresh response');
  return parsed.data;
}
