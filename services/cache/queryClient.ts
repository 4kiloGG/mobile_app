import { QueryClient, focusManager } from '@tanstack/react-query';
import { AppState, AppStateStatus } from 'react-native';

let queryClient: QueryClient | null = null;
let focusManagerConfigured = false;

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: 1,
        staleTime: 1000 * 60, // cache offering data for one minute before marking stale
        gcTime: 1000 * 60 * 5, // garbage collect unused queries after five minutes
        refetchOnReconnect: true,
        refetchOnMount: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

function configureFocusManager() {
  if (focusManagerConfigured) {
    return;
  }

  focusManager.setEventListener(handleFocus => {
    const onAppStateChange = (status: AppStateStatus) => {
      handleFocus(status === 'active');
    };

    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => subscription.remove();
  });

  focusManagerConfigured = true;
}

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = createQueryClient();
    configureFocusManager();
  }

  return queryClient;
}

export const queryKeys = {
  courses: {
    myCourses: () => ['courses', 'my'] as const,
    recordings: (courseId: string) => ['courses', 'recordings', courseId] as const,
    offering: (offeringId: string) => ['courses', 'offering', offeringId] as const,
    schedule: (offeringId: string) => ['courses', 'schedule', offeringId] as const,
    attendanceWindow: (offeringId: string) => ['courses', 'attendance-window', offeringId] as const,
  },
} as const;
