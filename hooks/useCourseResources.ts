import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getCourseResources } from '@/services/courses';
import type { CourseResource, CourseResourcesList } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

export interface UseCourseResourcesResult {
  items: CourseResource[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  hasData: boolean;
}

export function useCourseResources(courseId: string | null | undefined): UseCourseResourcesResult {
  const { token } = useAuth();
  const enabled = Boolean(token && courseId);

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<CourseResourcesList>({
    queryKey: courseId ? queryKeys.courses.resources(courseId) : ['courses', 'resources', 'unbound'],
    queryFn: () => {
      if (!token || !courseId) {
        throw new Error('Missing authentication or course identifier.');
      }
      return getCourseResources(token, courseId);
    },
    enabled,
  });

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }
    await refetch();
  }, [enabled, refetch]);

  const items = enabled ? data?.items ?? [] : [];
  const normalizedError = enabled ? (error instanceof Error ? error : error ? new Error('Failed to load resources') : null) : null;
  const loading = enabled ? isLoading : false;
  const refreshing = enabled ? isFetching : false;
  const hasData = useMemo(() => items.length > 0, [items]);

  return {
    items,
    loading,
    refreshing,
    error: normalizedError,
    refresh,
    hasData,
  };
}
