import { apiGet } from './api/client';

export interface AnnouncementSummary {
  id: string;
  title: string;
  created_at: string;
  tags?: string[];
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

export async function listAnnouncements(params: { limit?: number; cursor?: string } = {}): Promise<AnnouncementListResponse> {
  const q: string[] = [];
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  return apiGet<AnnouncementListResponse>(`/announcements${qs}`);
}

export async function getAnnouncement(id: string): Promise<Announcement> {
  return apiGet<Announcement>(`/announcements/${id}`);
}
