import { apiGet, apiRequest } from './api/client';
import { Profile, ProfileUpdateInput } from '../schemas/profile';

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
