import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getResource } from '@/services/courses';
import type { CourseResource } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

interface UseCourseResourceOptions {
  enabled?: boolean;
}

interface UseCourseResourceResult {
  resource: CourseResource | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useCourseResource(
  resourceId: string | null | undefined,
  options: UseCourseResourceOptions = {},
): UseCourseResourceResult {
  const { token } = useAuth();
  const enabled = Boolean(token && resourceId && (options.enabled ?? true));

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: resourceId ? queryKeys.courses.resource(resourceId) : ['courses', 'resource', 'unbound'],
    queryFn: async () => {
      if (!token || !resourceId) {
        throw new Error('Missing authentication or resource identifier.');
      }
      const detail = await getResource(token, resourceId);
      return detail.resource;
    },
    enabled,
  });

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }
    await refetch();
  }, [enabled, refetch]);

  const normalizedError = enabled
    ? error instanceof Error
      ? error
      : error
      ? new Error('Failed to load resource')
      : null
    : null;

  const resource = enabled ? data ?? null : null;
  const loading = enabled ? isLoading || isFetching : false;

  return {
    resource,
    loading,
    error: normalizedError,
    refresh,
  };
}
