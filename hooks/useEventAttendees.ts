import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { eventKeys } from '@/services/cache/keys-attendance';
import { listEventAttendees } from '@/services/events/events';

/** Staff list of an event's check-ins (`GET /events/{id}/attendees`). */
export function useEventAttendees(eventId: string | null | undefined, enabled = true) {
  const { token } = useAuth();
  const active = Boolean(token && eventId) && enabled;

  return useQuery({
    queryKey: eventKeys.attendees(eventId ?? 'none'),
    queryFn: () => listEventAttendees(eventId!, token!),
    enabled: active,
  });
}
