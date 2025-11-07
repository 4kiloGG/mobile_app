import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getCourseRecordings } from '@/services/courses';
import type { CourseRecordingsList, CourseRecording } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

interface UseCourseRecordingsResult {
  items: CourseRecording[];
  loading: boolean;
  refreshing: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  hasData: boolean;
}

export function useCourseRecordings(courseId: string | null | undefined): UseCourseRecordingsResult {
  const { token } = useAuth();
  const enabled = Boolean(token && courseId);

  const {
    data,
    error,
    isLoading,
    isFetching,
    refetch,
  } = useQuery<CourseRecordingsList>({
    queryKey: courseId ? queryKeys.courses.recordings(courseId) : ['courses', 'recordings', 'unbound'],
    queryFn: () => {
      if (!token || !courseId) {
        throw new Error('Missing authentication or course identifier.');
      }
      return getCourseRecordings(token, courseId);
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
  const normalizedError = enabled ? (error instanceof Error ? error : error ? new Error('Failed to load recordings') : null) : null;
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
