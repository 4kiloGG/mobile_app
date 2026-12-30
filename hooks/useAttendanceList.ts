import { useCallback } from 'react';

import { useAuth } from '@/contexts/AuthContext';
import { usePagedList } from '@/hooks/usePagedList';
import type { AttendanceListParams, AttendanceResponse } from '@/schemas/attendance';
import { attendanceKeys } from '@/services/cache/keys-attendance';
import { listAttendancePage } from '@/services/attendance';

const ATTENDANCE_PAGE_SIZE = 50;

/** The staff attendance list for one target (a course week or an event), paged by cursor. */
export function useAttendanceList(params: AttendanceListParams, enabled = true) {
  const { token } = useAuth();
  const hasTarget = Boolean(
    params.course_offering_id || params.event_id || params.run_id || params.course_id
  );
  const active = Boolean(token) && hasTarget && enabled;

  const fetchPage = useCallback(
    async (cursor: string | null) => {
      const page = await listAttendancePage(token!, {
        ...params,
        limit: ATTENDANCE_PAGE_SIZE,
        cursor: cursor ?? undefined,
      });
      return { items: page.records, next_cursor: page.next_cursor };
    },
    [token, params.course_offering_id, params.event_id, params.run_id, params.course_id, params.student_id, params.week_id]
  );

  return usePagedList<AttendanceResponse>({
    queryKey: attendanceKeys.list(params),
    fetchPage,
    enabled: active,
  });
}
