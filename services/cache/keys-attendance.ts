import type { AttendanceListParams } from '@/schemas/attendance';

/**
 * Query keys for attendance.
 * Invalidate `attendanceKeys.meAll()` and `attendanceKeys.lists()` after a mark or an undo.
 */
export const attendanceKeys = {
  all: ['attendance'] as const,
  meAll: () => ['attendance', 'me'] as const,
  me: (runId?: string | null) => ['attendance', 'me', runId ?? 'all'] as const,
  lists: () => ['attendance', 'list'] as const,
  list: (params: AttendanceListParams) => ['attendance', 'list', params] as const,
};
