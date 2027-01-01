import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { adminKeys } from '@/services/cache/keys-admin';
import { getAdminStats } from '@/services/admin';

export function useAdminStats() {
  const { token, isAdmin } = useAuth();

  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => {
      if (!token) throw new Error('You must be signed in');
      return getAdminStats(token);
    },
    enabled: Boolean(token) && isAdmin,
    staleTime: 30_000,
  });
}
