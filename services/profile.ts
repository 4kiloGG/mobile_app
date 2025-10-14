import { apiGet, apiRequest, apiUpload } from './api/client';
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

interface UploadParams {
  uri: string;
  name?: string;
  type?: string;
}

export function uploadProfilePhoto(token: string, params: UploadParams) {
  const form = new FormData();
  form.append('file', {
    uri: params.uri,
    name: params.name || 'profile.jpg',
    type: params.type || 'image/jpeg',
  } as any);
  return apiUpload<MeProfileResponse>('/profile/me/photo', form, token);
}
