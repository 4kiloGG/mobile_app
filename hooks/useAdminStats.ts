import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { adminKeys } from '@/services/cache/keys-admin';
import { getAdminStats } from '@/services/admin';

export function useAdminStats() {
  const { token } = useAuth();

  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => {
      if (!token) throw new Error('You must be signed in');
      return getAdminStats(token);
    },
    enabled: Boolean(token),
    staleTime: 30_000,
  });
}
