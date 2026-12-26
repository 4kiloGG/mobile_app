import type { QueryClient } from '@tanstack/react-query';

import { getQueryClient } from './queryClient';
import { attendanceKeys, eventKeys } from './keys-attendance';
import { contentKeys } from './keys-content';

/** Reload everything that shows attendance after a mark, a manual mark or an undo. */
export function invalidateAttendanceCaches(client?: QueryClient): Promise<void> {
  const qc = client ?? getQueryClient();
  return Promise.all([
    qc.invalidateQueries({ queryKey: attendanceKeys.meAll() }),
    qc.invalidateQueries({ queryKey: attendanceKeys.lists() }),
    qc.invalidateQueries({ queryKey: contentKeys.home.attendance() }),
    // A checked-in event changes `attended` on event lists/detail and the staff attendee list.
    qc.invalidateQueries({ queryKey: eventKeys.all }),
    qc.invalidateQueries({ queryKey: contentKeys.home.events() }),
  ]).then(() => undefined, () => undefined);
}

/** Reload event lists, details and attendee lists after an event is created, edited or deleted. */
export function invalidateEventCaches(client?: QueryClient): Promise<void> {
  const qc = client ?? getQueryClient();
  return Promise.all([
    qc.invalidateQueries({ queryKey: eventKeys.all }),
    qc.invalidateQueries({ queryKey: contentKeys.home.events() }),
  ]).then(() => undefined, () => undefined);
}

/**
 * The API services invalidate the app's shared client. When a screen uses its own
 * QueryClient (tests, isolated providers) the active queries live there instead.
 */
export function invalidateAttendanceInClient(client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateAttendanceCaches(client);
}

export function invalidateEventsInClient(client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateEventCaches(client);
}
