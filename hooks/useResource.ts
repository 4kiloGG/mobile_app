import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { contentKeys } from '@/services/cache/keys-content';
import { getResource } from '@/services/resources';

export function useResource(id: string) {
  const { token } = useAuth();
  return useQuery({
    queryKey: contentKeys.library.item(id),
    queryFn: () => getResource(id, token ?? undefined),
    enabled: Boolean(id && token),
  });
}
