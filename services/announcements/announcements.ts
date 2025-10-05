import { apiGet } from '@/services/api/client';
import { EventEmitter } from 'events';

export interface AnnouncementSummary {
  id: string;
  title: string;
  created_at: string;
  tags?: string[] | null;
  image_path?: string | null;
  image_alt?: string | null;
  image_url?: string | null; // server-computed public URL
}

export interface Announcement extends AnnouncementSummary {
  body: string;
  updated_at?: string;
  created_by?: string | null;
}

export interface AnnouncementListResponse {
  items: AnnouncementSummary[];
  next_cursor?: string | null;
}

export async function listAnnouncements(params: { limit?: number; cursor?: string; tag?: string } = {}): Promise<AnnouncementListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  if (params.tag) q.push(`tag=${encodeURIComponent(params.tag)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  return apiGet<AnnouncementListResponse>(`/announcements${qs}`);
}

export async function getAnnouncement(id: string): Promise<Announcement> {
  return apiGet<Announcement>(`/announcements/${id}`);
}

// Simple in-memory event emitter for optimistic UI sync
export const announcementsEvents = new EventEmitter();
