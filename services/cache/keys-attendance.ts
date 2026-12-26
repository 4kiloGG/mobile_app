import type { AttendanceListParams } from '@/schemas/attendance';
import type { EventWhen } from '@/schemas/events';

/**
 * Query keys for attendance and events.
 * Invalidate `attendanceKeys.meAll()` and `attendanceKeys.lists()` after a mark or an undo;
 * invalidate `eventKeys.all` after an event is created, edited or deleted.
 */
export const attendanceKeys = {
  all: ['attendance'] as const,
  meAll: () => ['attendance', 'me'] as const,
  me: (runId?: string | null) => ['attendance', 'me', runId ?? 'all'] as const,
  lists: () => ['attendance', 'list'] as const,
  list: (params: AttendanceListParams) => ['attendance', 'list', params] as const,
};

export const eventKeys = {
  all: ['events'] as const,
  lists: () => ['events', 'list'] as const,
  list: (when: EventWhen) => ['events', 'list', when] as const,
  detail: (eventId: string) => ['events', 'detail', eventId] as const,
  attendees: (eventId: string) => ['events', 'attendees', eventId] as const,
};
