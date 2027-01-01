import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { QueryClient } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { contentKeys } from '@/services/cache/keys-content';
import { queryKeys } from '@/services/cache/queryClient';
import { listOpenCourseRuns, registerForCourseRun } from '@/services/course-runs';

/** Reload what a new registration changes: my courses, the open list, and attendance on the home screen. */
export function reloadAfterRegistration(client: QueryClient) {
  void client.invalidateQueries({ queryKey: queryKeys.courses.myCourses() });
  void client.invalidateQueries({ queryKey: queryKeys.courses.openRuns() });
  void client.invalidateQueries({ queryKey: contentKeys.home.attendance() });
}

export function useOpenCourseRuns() {
  const { token } = useAuth();
  return useQuery({
    queryKey: queryKeys.courses.openRuns(),
    queryFn: () => listOpenCourseRuns(token!),
    enabled: Boolean(token),
  });
}

/** Register by run id or by the text of a scanned registration QR. */
export function useCourseRegistration() {
  const { token } = useAuth();
  const client = useQueryClient();
  const { mutateAsync, isPending } = useMutation({
    mutationFn: (target: { run_id: string } | { qr_code: string }) => {
      if (!token) throw new Error('Please sign in again.');
      return registerForCourseRun(token, target);
    },
    // Also after a failure: the run may have closed since the list was loaded.
    onSettled: () => reloadAfterRegistration(client),
  });
  return { register: mutateAsync, registering: isPending };
}
