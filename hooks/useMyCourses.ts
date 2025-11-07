import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getMyCourses } from '@/services/courses';
import type { MyCoursesResponse, MyCourseSummary } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

interface UseMyCoursesResult {
  items: MyCourseSummary[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  hasData: boolean;
}

export function useMyCourses(): UseMyCoursesResult {
  const { token } = useAuth();
  const enabled = Boolean(token);

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<MyCoursesResponse>({
    queryKey: queryKeys.courses.myCourses(),
    queryFn: () => {
      if (!token) {
        throw new Error('Missing authentication token.');
      }
      return getMyCourses(token);
    },
    enabled,
  });

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }
    await refetch({ throwOnError: false });
  }, [enabled, refetch]);

  const items = useMemo(() => data?.items ?? [], [data]);
  const normalizedError = enabled
    ? error instanceof Error
      ? error
      : error
        ? new Error('Failed to load courses.')
        : null
    : null;

  return {
    items,
    loading: enabled ? isLoading : false,
    refreshing: enabled ? isFetching : false,
    error: normalizedError,
    refresh,
    hasData: items.length > 0,
  };
}
