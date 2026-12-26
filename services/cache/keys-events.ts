import type { EventWhen } from '@/schemas/events';

/** Query keys for events. Invalidate `eventKeys.all` after an event is created, edited or deleted. */
export const eventKeys = {
  all: ['events'] as const,
  lists: () => ['events', 'list'] as const,
  list: (when: EventWhen) => ['events', 'list', when] as const,
  detail: (eventId: string) => ['events', 'detail', eventId] as const,
  attendees: (eventId: string) => ['events', 'attendees', eventId] as const,
};
