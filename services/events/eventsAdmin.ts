import { apiPost, apiRequest, apiDelete } from '../api/client';
import type { EventSummary, EventType } from './events';
import { emitEventCreated, emitEventUpdated, emitEventDeleted } from './eventsLive';
import { invalidateAfterEventDelete, invalidateEventCaches } from '../cache/invalidate-events';

export interface EventCreatePayload {
  title: string;
  description?: string | null;
  event_type_id?: string | null;
  starts_at: string; // ISO
  ends_at: string; // ISO (required)
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  reminder_offsets_minutes?: number[];
  image_path?: string | null;
  image_alt?: string | null;
}

export interface EventUpdatePayload {
  title?: string;
  description?: string | null;
  event_type_id?: string | null;
  starts_at?: string; // ISO
  ends_at?: string | null;
  qr_opens_at?: string | null;
  qr_closes_at?: string | null;
  location?: string | null;
  reminder_offsets_minutes?: number[];
  image_path?: string | null;
  image_alt?: string | null;
}

export async function createEvent(body: EventCreatePayload, token: string): Promise<EventSummary> {
  const created = await apiPost<EventSummary>('/events/', body, token);
  emitEventCreated(created);
  invalidateEventCaches();
  return created;
}

export async function updateEvent(id: string, patch: EventUpdatePayload, token: string): Promise<EventSummary> {
  const updated = await apiRequest<EventSummary>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(patch), token });
  emitEventUpdated(updated);
  invalidateEventCaches();
  return updated;
}

export async function deleteEvent(id: string, token: string): Promise<void> {
  await apiDelete(`/events/${id}`, token);
  emitEventDeleted(id);
  invalidateAfterEventDelete(id);
}

export async function createEventType(
  payload: { name: string; description?: string | null; sort_order?: number },
  token: string
): Promise<EventType> {
  return apiPost<EventType>('/events/types', payload, token);
}

export async function updateEventType(
  id: string,
  payload: { name?: string; description?: string | null; active?: boolean; sort_order?: number },
  token: string
): Promise<EventType> {
  return apiRequest<EventType>(`/events/types/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
    token,
  });
}

export async function runDueEventReminders(
  token: string
): Promise<{ sent_count: number; items: Array<{ event_id: string; event_title: string; offset_minutes: number; scheduled_for: string; recipient_count: number }> }> {
  return apiPost('/events/reminders/run', {}, token);
}
