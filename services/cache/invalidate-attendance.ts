import type { QueryClient } from '@tanstack/react-query';

import { getQueryClient } from './queryClient';
import { attendanceKeys } from './keys-attendance';
import { eventKeys } from './keys-events';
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

/**
 * The API services invalidate the app's shared client. When a screen uses its own
 * QueryClient (tests, isolated providers) the active queries live there instead.
 */
export function invalidateAttendanceInClient(client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateAttendanceCaches(client);
}
