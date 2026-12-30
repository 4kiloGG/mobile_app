import { useQueries } from '@tanstack/react-query';
import { listRunRegistrationRequests } from '@/services/course-runs';
import { courseRunKeys } from '@/services/cache/keys-course-runs';
import type { CourseRun } from '@/schemas/course-runs';

export function useRunRegistrationRequests(runs: CourseRun[], token: string | null) {
  return useQueries({
    queries: runs.map(run => ({
      queryKey: courseRunKeys.registrationRequests(run.id),
      queryFn: () => listRunRegistrationRequests(token!, run.id),
      enabled: !!token,
      refetchInterval: (query: any) => (query.state.data?.telegram_counts?.queued ?? 0) > 0 ? 2000 : false,
    })),
  });
}
