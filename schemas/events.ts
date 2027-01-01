import { z } from 'zod';

export const eventWhenSchema = z.enum(['upcoming', 'past']);
export type EventWhen = z.infer<typeof eventWhenSchema>;

export const eventTypeSchema = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  active: z.boolean(),
  sort_order: z.number(),
  created_at: z.string().nullable().optional(),
  updated_at: z.string().nullable().optional(),
});
export type EventType = z.infer<typeof eventTypeSchema>;

export const eventSummarySchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string().nullable().optional(),
  event_type_id: z.string().nullable().optional(),
  event_type_name: z.string().nullable().optional(),
  starts_at: z.string(),
  ends_at: z.string().nullable().optional(),
  qr_opens_at: z.string().nullable().optional(),
  qr_closes_at: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  reminder_offsets_minutes: z.array(z.number()).optional(),
  created_at: z.string().optional(),
  updated_at: z.string().nullable().optional(),
  image_path: z.string().nullable().optional(),
  image_alt: z.string().nullable().optional(),
  image_url: z.string().nullable().optional(),
  /** Set by the API for the signed-in user: whether they checked in to this event. */
  attended: z.boolean().optional(),
});
export type EventSummary = z.infer<typeof eventSummarySchema>;

export const eventListResponseSchema = z.object({
  items: z.array(eventSummarySchema),
  next_cursor: z.string().nullable().optional(),
});
export type EventListResponse = z.infer<typeof eventListResponseSchema>;

export const eventAttendeeSchema = z.object({
  name: z.string(),
  batch_year: z.number().int().nullable().optional(),
  timestamp: z.string(),
  method: z.enum(['qr', 'manual']),
});
export type EventAttendee = z.infer<typeof eventAttendeeSchema>;

export const eventAttendeesResponseSchema = z.object({
  items: z.array(eventAttendeeSchema),
});
export type EventAttendeesResponse = z.infer<typeof eventAttendeesResponseSchema>;
