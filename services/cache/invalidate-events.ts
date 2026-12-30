import type { QueryClient } from '@tanstack/react-query';

import { getQueryClient } from './queryClient';
import { eventKeys } from './keys-events';
import { contentKeys } from './keys-content';

/** Reload event lists, details and attendee lists after an event is created or edited. */
export function invalidateEventCaches(client?: QueryClient): Promise<void> {
  const qc = client ?? getQueryClient();
  return Promise.all([
    qc.invalidateQueries({ queryKey: eventKeys.all }),
    qc.invalidateQueries({ queryKey: contentKeys.home.events() }),
  ]).then(() => undefined, () => undefined);
}

/** Remove deleted event detail/attendee caches (prevents 404 refetches while unmounting) and reload lists. */
export function invalidateAfterEventDelete(eventId: string, client?: QueryClient): Promise<void> {
  const qc = client ?? getQueryClient();
  qc.removeQueries({ queryKey: eventKeys.detail(eventId) });
  qc.removeQueries({ queryKey: eventKeys.attendees(eventId) });
  return Promise.all([
    qc.invalidateQueries({ queryKey: eventKeys.lists() }),
    qc.invalidateQueries({ queryKey: contentKeys.home.events() }),
  ]).then(() => undefined, () => undefined);
}

/**
 * The API services invalidate the app's shared client. When a screen uses its own
 * QueryClient (tests, isolated providers) the active queries live there instead.
 */
export function invalidateEventsInClient(client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateEventCaches(client);
}

export function invalidateEventDeleteInClient(eventId: string, client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateAfterEventDelete(eventId, client);
}
