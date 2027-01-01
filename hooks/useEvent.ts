import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { eventKeys } from '@/services/cache/keys-events';
import { getEvent } from '@/services/events/events';

interface UseEventOptions {
  enabled?: boolean;
}

/** One event with the signed-in user's `attended` flag. */
export function useEvent(eventId: string | null | undefined, options: UseEventOptions = {}) {
  const { token } = useAuth();
  const enabled = Boolean(eventId && token) && (options.enabled ?? true);

  return useQuery({
    queryKey: eventKeys.detail(eventId ?? 'none'),
    queryFn: () => getEvent(eventId!, token ?? undefined),
    enabled,
  });
}
