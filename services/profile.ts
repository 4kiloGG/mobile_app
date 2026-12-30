import { apiGet, apiRequest, apiDelete, apiUpload } from './api/client';
import { Platform } from 'react-native';
import { Profile, ProfileUpdateInput, BatchHistoryEntry, batchHistoryEntrySchema } from '../schemas/profile';
import { z } from 'zod';

const batchHistoryListSchema = z.object({
  items: z.array(batchHistoryEntrySchema),
});

export interface MeProfileResponse {
  profile: Profile;
  profile_complete: boolean;
}

export function getMyProfile(token: string) {
  return apiGet<MeProfileResponse>('/profile/me', token);
}

export function updateMyProfile(token: string, data: ProfileUpdateInput) {
  return apiRequest<MeProfileResponse>('/profile/me', { method: 'PATCH', body: JSON.stringify(data), token });
}

interface UploadParams {
  uri: string;
  name?: string;
  type?: string;
}

export async function uploadProfilePhoto(token: string, params: UploadParams) {
  const form = new FormData();
  const name = params.name || 'profile.jpg';
  const mime = params.type || 'image/jpeg';

  if (Platform.OS === 'web') {
    // On web, convert the URI (blob/object URL) to a File
    const resp = await fetch(params.uri);
    const blob = await resp.blob();
    const file = new File([blob], name, { type: blob.type || mime });
    form.append('file', file);
  } else {
    // Native RN fetch understands { uri, name, type }
    form.append('file', { uri: params.uri, name, type: mime } as any);
  }

  return apiUpload<MeProfileResponse>('/profile/me/photo', form, token);
}

export async function getProfilePhotoSignedUrl(token: string, expiresIn: number = 3600) {
  return apiGet<{ url: string; expires_in: number }>(`/profile/me/photo/signed-url?expires_in=${expiresIn}`, token);
}

export async function getMyBatchHistory(token: string): Promise<BatchHistoryEntry[]> {
  const raw = await apiGet('/profile/me/batch-history', token);
  const parsed = batchHistoryListSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('Malformed batch history response');
  }
  return parsed.data.items;
}

// ─── Telegram linking ────────────────────────────────────────────────────────

export interface TelegramLinkResponse {
  /** Deep-link URL the user opens to connect their Telegram account to the bot. */
  url: string;
  /** ISO-8601 timestamp after which the link expires (15 minutes). */
  expires_at: string;
}

/**
 * Request a one-time Telegram linking URL from the backend.
 * The backend returns 503 with detail "telegram_not_configured" when the bot
 * token is absent (e.g., on a fresh local backend); callers should handle that
 * code gracefully.
 */
export async function createTelegramLink(token: string): Promise<TelegramLinkResponse> {
  return apiRequest<TelegramLinkResponse>('/profile/me/telegram/link', {
    method: 'POST',
    token,
  });
}

/**
 * Remove the Telegram link from the current user's profile.
 */
export async function unlinkTelegram(token: string): Promise<void> {
  await apiDelete('/profile/me/telegram', token);
}