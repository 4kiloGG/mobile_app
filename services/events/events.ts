import { apiGet } from '@/services/api/client';

export interface EventSummary {
  id: string;
  title: string;
  description?: string | null;
  starts_at: string;
  ends_at?: string | null;
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  created_at: string;
  image_path?: string | null;
  image_alt?: string | null;
  attended?: boolean;
}

export interface UpcomingEventsResponse {
  items: EventSummary[];
  next_cursor?: string | null;
}

export async function getEvent(eventId: string): Promise<EventSummary> {
  return apiGet<EventSummary>(`/events/${eventId}`);
}

export async function listUpcomingEvents(params: { days?: number; limit?: number; cursor?: string } = {}): Promise<UpcomingEventsResponse> {
  const q: string[] = [];
  if (params.days) q.push(`days=${params.days}`);
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  return apiGet<UpcomingEventsResponse>(`/events/upcoming${qs}`);
}
