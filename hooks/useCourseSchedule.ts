import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { getCurrentSessionWindow, getOfferingSchedule } from '@/services/courses';
import type { AttendanceWindowStatus, CourseCurriculumResponse } from '@/services/courses';
import { queryKeys } from '@/services/cache/queryClient';

interface UseCourseScheduleOptions {
  skipWindowCheck?: boolean;
}

interface UseCourseScheduleResult {
  schedule: CourseCurriculumResponse | null;
  windowStatus: AttendanceWindowStatus | null;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
  hasWeeks: boolean;
}

export function useCourseSchedule(
  offeringId: string | null | undefined,
  options: UseCourseScheduleOptions = {},
): UseCourseScheduleResult {
  const { token } = useAuth();
  const enabled = Boolean(token && offeringId);
  const windowEnabled = enabled && !options.skipWindowCheck;

  const {
    data: scheduleData,
    error: scheduleError,
    isLoading: scheduleLoading,
    isFetching: scheduleFetching,
    refetch: refetchSchedule,
  } = useQuery<CourseCurriculumResponse>({
    queryKey: offeringId ? queryKeys.courses.schedule(offeringId) : ['courses', 'schedule', 'unbound'],
    queryFn: () => {
      if (!token || !offeringId) {
        throw new Error('Missing authentication or offering identifier.');
      }
      return getOfferingSchedule(offeringId, token);
    },
    enabled,
  });

  const {
    data: windowData,
    error: windowError,
    isLoading: windowLoading,
    isFetching: windowFetching,
    refetch: refetchWindow,
  } = useQuery<AttendanceWindowStatus>({
    queryKey: offeringId ? queryKeys.courses.attendanceWindow(offeringId) : ['courses', 'attendance-window', 'unbound'],
    queryFn: () => {
      if (!token || !offeringId) {
        throw new Error('Missing authentication or offering identifier.');
      }
      return getCurrentSessionWindow(offeringId, token);
    },
    enabled: windowEnabled,
    // Keep the visible scan action in sync as an offering window opens or closes.
    refetchInterval: windowEnabled ? 30_000 : false,
  });

  const refresh = useCallback(async () => {
    if (!enabled) {
      return;
    }

    await Promise.all([
      refetchSchedule(),
      windowEnabled ? refetchWindow() : Promise.resolve(),
    ]);
  }, [enabled, refetchSchedule, refetchWindow, windowEnabled]);

  const schedule = enabled ? scheduleData ?? null : null;
  const windowStatus = windowEnabled ? windowData ?? null : null;
  const scheduleNormalizedError = scheduleError instanceof Error
    ? scheduleError
    : scheduleError
    ? new Error('Failed to load course schedule')
    : null;
  const windowNormalizedError = windowError instanceof Error
    ? windowError
    : windowError
    ? new Error('Failed to load attendance window')
    : null;
  const normalizedError = enabled ? (scheduleNormalizedError ?? windowNormalizedError) : null;

  const loading = enabled
    ? scheduleLoading || scheduleFetching || (windowEnabled && (windowLoading || windowFetching))
    : false;

  const hasWeeks = useMemo(() => Boolean(schedule?.weeks?.length), [schedule?.weeks]);

  return {
    schedule,
    windowStatus,
    loading,
    error: normalizedError,
    refresh,
    hasWeeks,
  };
}
