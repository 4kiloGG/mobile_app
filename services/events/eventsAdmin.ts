import { apiPost, apiRequest, apiDelete } from '../api/client';
import type { EventSummary } from './events';
import { emitEventCreated, emitEventUpdated, emitEventDeleted } from './eventsLive';

export interface EventCreatePayload {
  title: string;
  description?: string | null;
  starts_at: string; // ISO
  ends_at: string; // ISO (required)
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  image_path?: string | null;
  image_alt?: string | null;
}

export interface EventUpdatePayload {
  title?: string;
  description?: string | null;
  starts_at?: string; // ISO
  ends_at?: string | null;
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  image_path?: string | null;
  image_alt?: string | null;
}

export async function createEvent(body: EventCreatePayload, token: string): Promise<EventSummary> {
  const created = await apiPost<EventSummary>('/events/', body, token);
  emitEventCreated(created);
  return created;
}

export async function updateEvent(id: string, patch: EventUpdatePayload, token: string): Promise<EventSummary> {
  const updated = await apiRequest<EventSummary>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(patch), token });
  emitEventUpdated(updated);
  return updated;
}

export async function deleteEvent(id: string, token: string): Promise<void> {
  await apiDelete(`/events/${id}`, token);
  emitEventDeleted(id);
}
