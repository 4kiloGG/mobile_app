import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getOffering } from '@/services/courses';
import type { CourseOfferingDetail } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

interface UseCourseOfferingResult {
  offering: CourseOfferingDetail | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  hasData: boolean;
}

export function useCourseOffering(offeringId: string | null | undefined): UseCourseOfferingResult {
  const { token } = useAuth();
  const enabled = Boolean(token && offeringId);

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<CourseOfferingDetail>({
    queryKey: offeringId ? queryKeys.courses.offering(offeringId) : ['courses', 'offering', 'unbound'],
    queryFn: () => {
      if (!token || !offeringId) {
        throw new Error('Missing authentication or offering identifier.');
      }
      return getOffering(offeringId, token);
    },
    enabled,
  });

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }
    await refetch();
  }, [enabled, refetch]);

  const offering = enabled ? data ?? null : null;
  const normalizedError = enabled ? (error instanceof Error ? error : error ? new Error('Failed to load offering') : null) : null;
  const loading = enabled ? isLoading || isFetching : false;
  const hasData = useMemo(() => Boolean(offering), [offering]);

  return {
    offering,
    loading,
    error: normalizedError,
    refresh,
    hasData,
  };
}