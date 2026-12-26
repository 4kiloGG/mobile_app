import { apiGet } from '@/services/api/client';
import {
  eventAttendeesResponseSchema,
  eventListResponseSchema,
  eventSummarySchema,
  type EventAttendee,
  type EventSummary,
  type EventType,
  type EventWhen,
} from '@/schemas/events';

export type { EventAttendee, EventSummary, EventType, EventWhen };

export type UpcomingEventsResponse = {
  items: EventSummary[];
  next_cursor?: string | null;
};

export interface ListEventsParams {
  when?: EventWhen;
  days?: number;
  event_type_id?: string;
  limit?: number;
  cursor?: string;
}

export interface UpcomingEventsParams {
  days?: number;
  event_type_id?: string;
  limit?: number;
  cursor?: string;
}

export async function listEventTypes(includeInactive = false, token?: string): Promise<EventType[]> {
  const qs = includeInactive ? '?include_inactive=true' : '';
  const raw = await apiGet<{ items: EventType[] }>(`/events/types${qs}`, token);
  return Array.isArray(raw?.items) ? raw.items : [];
}

export async function getEvent(eventId: string, token?: string): Promise<EventSummary> {
  const raw = await apiGet(`/events/${encodeURIComponent(eventId)}`, token);
  const parsed = eventSummarySchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid event response format: ${parsed.error.message}`);
  }
  return parsed.data;
}

/** Upcoming or past events. Each `when` pages with its own cursor. */
export async function listEvents(
  params: ListEventsParams | EventWhen = {},
  token?: string
): Promise<UpcomingEventsResponse> {
  const options: ListEventsParams = typeof params === 'string' ? { when: params } : params;
  const when: EventWhen = options.when ?? 'upcoming';
  const q: string[] = [`when=${when}`];
  if (options.days != null && when === 'upcoming') q.push(`days=${options.days}`);
  if (options.event_type_id) q.push(`event_type_id=${encodeURIComponent(options.event_type_id)}`);
  if (options.limit != null) q.push(`limit=${options.limit}`);
  if (options.cursor) q.push(`cursor=${encodeURIComponent(options.cursor)}`);
  const raw = await apiGet(`/events?${q.join('&')}`, token);
  const parsed = eventListResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid events response format: ${parsed.error.message}`);
  }
  return parsed.data;
}

export async function listUpcomingEvents(
  params: UpcomingEventsParams = {},
  token?: string
): Promise<UpcomingEventsResponse> {
  return listEvents(
    {
      when: 'upcoming',
      days: params.days,
      event_type_id: params.event_type_id,
      limit: params.limit,
      cursor: params.cursor,
    },
    token
  );
}

export async function listPastEvents(
  params: Omit<UpcomingEventsParams, 'days' | 'event_type_id'> = {},
  token?: string
): Promise<UpcomingEventsResponse> {
  return listEvents({ when: 'past', limit: params.limit, cursor: params.cursor }, token);
}

/** Staff list of who checked in to an event. */
export async function listEventAttendees(eventId: string, token: string): Promise<EventAttendee[]> {
  const raw = await apiGet(`/events/${encodeURIComponent(eventId)}/attendees`, token);
  const parsed = eventAttendeesResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid event attendees response format: ${parsed.error.message}`);
  }
  return parsed.data.items;
}
