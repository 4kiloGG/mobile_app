import { apiPost, apiRequest, apiDelete } from './api/client';
import type { Announcement } from './announcements/announcements';

export interface AnnouncementUpdatePayload {
  title?: string;
  body?: string;
  tags?: string[];
}

export async function createAnnouncement(body: { title: string; body: string; tags?: string[] }, token: string): Promise<Announcement> {
  return apiPost<Announcement>('/announcements/', body, token);
}

export async function updateAnnouncement(id: string, patch: AnnouncementUpdatePayload, token: string): Promise<Announcement> {
  return apiRequest<Announcement>(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(patch), token });
}

export async function deleteAnnouncement(id: string, token: string): Promise<void> {
  await apiDelete(`/announcements/${id}`, token);
}
