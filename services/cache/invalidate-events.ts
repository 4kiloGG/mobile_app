import type { QueryClient } from '@tanstack/react-query';

import { getQueryClient } from './queryClient';
import { eventKeys } from './keys-events';
import { contentKeys } from './keys-content';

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
export function invalidateEventsInClient(client: QueryClient): void {
  if (client !== getQueryClient()) void invalidateEventCaches(client);
}
