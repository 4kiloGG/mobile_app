import type { QueryClient } from '@tanstack/react-query';

import { getQueryClient, queryKeys } from '@/services/cache/queryClient';

function resolveClient(client?: QueryClient): QueryClient {
  return client ?? getQueryClient();
}

export function invalidateOfferingDetail(offeringId: string, client?: QueryClient): void {
  const queryClient = resolveClient(client);
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.offering(offeringId) });
}

export function invalidateOfferingSchedule(offeringId: string, client?: QueryClient): void {
  const queryClient = resolveClient(client);
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.schedule(offeringId) });
}

export function invalidateAttendanceWindow(offeringId: string, client?: QueryClient): void {
  const queryClient = resolveClient(client);
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.attendanceWindow(offeringId) });
}

export function invalidateOfferingBundle(offeringId: string, client?: QueryClient): void {
  const queryClient = resolveClient(client);
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.offering(offeringId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.schedule(offeringId) });
  queryClient.invalidateQueries({ queryKey: queryKeys.courses.attendanceWindow(offeringId) });
}
