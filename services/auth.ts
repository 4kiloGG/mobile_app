import { apiPost, ApiErrorShape } from './api/client';
import { LoginInput, loginResponseSchema, LoginResponse, PasswordResetConfirmInput } from '../schemas/auth';

export class EmailNotVerifiedError extends Error {
  constructor(message: string = 'Email not verified. Please check your inbox.') {
    super(message);
    this.name = 'EmailNotVerifiedError';
  }
}

export class PendingApprovalError extends Error {
  constructor(message: string = 'Account is pending approval. Please wait for admin approval.') {
    super(message);
    this.name = 'PendingApprovalError';
  }
}

export class AccountRejectedError extends Error {
  constructor(message: string = 'Account registration was rejected. Contact support.') {
    super(message);
    this.name = 'AccountRejectedError';
  }
}

export class AccountDisabledError extends Error {
  constructor(message: string = 'Account is disabled. Contact support.') {
    super(message);
    this.name = 'AccountDisabledError';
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
    // Handle 403 Forbidden errors with specific messages
    if (error?.status === 403) {
      const message = error?.message || '';
      
      if (message.includes('Email not verified')) {
        throw new EmailNotVerifiedError(error.message);
      }
      
      if (message.includes('pending approval')) {
        throw new PendingApprovalError(error.message);
      }
      
      if (message.includes('rejected')) {
        throw new AccountRejectedError(error.message);
      }
      
      if (message.includes('disabled')) {
        throw new AccountDisabledError(error.message);
      }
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

/** Emails a code if the account exists. The server answers the same either way. */
export async function requestPasswordReset(email: string): Promise<void> {
  await apiPost('/auth/password-reset', { email: email.trim() });
}

/** Sets a new password with the emailed code. Every device is signed out. */
export async function confirmPasswordReset(input: PasswordResetConfirmInput): Promise<void> {
  await apiPost('/auth/password-reset/confirm', input);
}
