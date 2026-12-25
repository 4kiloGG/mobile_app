import { apiGet } from '@/services/api/client';

export interface EventType {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  active: boolean;
  sort_order: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface EventSummary {
  id: string;
  title: string;
  description?: string | null;
  event_type_id?: string | null;
  event_type_name?: string | null;
  starts_at: string;
  ends_at?: string | null;
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  reminder_offsets_minutes?: number[];
  created_at: string;
  image_path?: string | null;
  image_alt?: string | null;
  attended?: boolean;
}

export interface UpcomingEventsResponse {
  items: EventSummary[];
  next_cursor?: string | null;
}

export async function listEventTypes(includeInactive = false, token?: string): Promise<EventType[]> {
  const qs = includeInactive ? '?include_inactive=true' : '';
  const raw = await apiGet<{ items: EventType[] }>(`/events/types${qs}`, token);
  return Array.isArray(raw?.items) ? raw.items : [];
}

export async function getEvent(eventId: string): Promise<EventSummary> {
  return apiGet<EventSummary>(`/events/${eventId}`);
}

export async function listUpcomingEvents(
  params: { days?: number; event_type_id?: string; limit?: number; cursor?: string } = {}
): Promise<UpcomingEventsResponse> {
  const q: string[] = [];
  if (params.days) q.push(`days=${params.days}`);
  if (params.event_type_id) q.push(`event_type_id=${encodeURIComponent(params.event_type_id)}`);
  if (params.limit) q.push(`limit=${params.limit}`);
  if (params.cursor) q.push(`cursor=${encodeURIComponent(params.cursor)}`);
  const qs = q.length ? `?${q.join('&')}` : '';
  return apiGet<UpcomingEventsResponse>(`/events/upcoming${qs}`);
}
