import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { attendanceKeys } from '@/services/cache/keys-attendance';
import { getMyAttendance } from '@/services/attendance';

interface UseMyAttendanceOptions {
  enabled?: boolean;
}

/** The signed-in student's attendance (`GET /attendance/me`), optionally narrowed to one run. */
export function useMyAttendance(runId?: string | null, options: UseMyAttendanceOptions = {}) {
  const { token } = useAuth();
  const enabled = Boolean(token) && (options.enabled ?? true);

  return useQuery({
    queryKey: attendanceKeys.me(runId),
    queryFn: () => getMyAttendance(token!, runId ?? undefined),
    enabled,
  });
}
