import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { usePagedList } from '@/hooks/usePagedList';
import type { EventSummary, EventWhen } from '@/schemas/events';
import { eventKeys } from '@/services/cache/keys-attendance';
import { listEvents } from '@/services/events/events';

export const EVENTS_PAGE_SIZE = 10;

/** Upcoming and past events keep separate queries, so each one pages on its own cursor. */
export function useEventsList(when: EventWhen) {
  const { token } = useAuth();

  const fetchPage = useCallback(
    (cursor: string | null) =>
      listEvents(
        {
          when,
          limit: EVENTS_PAGE_SIZE,
          cursor: cursor ?? undefined,
        },
        token ?? undefined
      ),
    [when, token]
  );

  return usePagedList<EventSummary>({
    queryKey: eventKeys.list(when),
    fetchPage,
    enabled: Boolean(token),
  });
}
