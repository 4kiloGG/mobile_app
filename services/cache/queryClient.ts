import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { addNetworkStateListener } from 'expo-network';
import { AppState, AppStateStatus } from 'react-native';

let queryClient: QueryClient | null = null;
let listenersConfigured = false;

const MAX_RETRIES = 2;

/** Retry only what may work next time: no connection, or a server error. */
export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  const status = (error as { status?: number } | null)?.status;
  if (status !== undefined) return status >= 500;
  // `fetch` throws a TypeError when the request never reached the server.
  return error instanceof TypeError;
}

function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // Fail and show the error when offline, instead of waiting with a spinner.
        networkMode: 'always',
        staleTime: 1000 * 60, // cache offering data for one minute before marking stale
        gcTime: 1000 * 60 * 5, // garbage collect unused queries after five minutes
        refetchOnReconnect: true,
      },
      mutations: {
        retry: 0,
        // Offline, the default would send the write later, after the user gave up on it.
        networkMode: 'always',
      },
    },
  });
}

function configureListeners() {
  if (listenersConfigured) {
    return;
  }

  focusManager.setEventListener(handleFocus => {
    const onAppStateChange = (status: AppStateStatus) => {
      handleFocus(status === 'active');
    };

    const subscription = AppState.addEventListener('change', onAppStateChange);
    return () => subscription?.remove?.();
  });

  // `isInternetReachable` is false on a Wi-Fi without internet, where a local backend still answers.
  onlineManager.setEventListener(setOnline => {
    const subscription = addNetworkStateListener(({ isConnected }) => setOnline(isConnected !== false));
    return () => subscription?.remove?.();
  });

  listenersConfigured = true;
}

export function getQueryClient(): QueryClient {
  if (!queryClient) {
    queryClient = createQueryClient();
    configureListeners();
  }

  return queryClient;
}

export const queryKeys = {
  courses: {
    myCourses: () => ['courses', 'my'] as const,
    openRuns: () => ['courses', 'open-runs'] as const,
    recordings: (courseId: string) => ['courses', 'recordings', courseId] as const,
    recording: (recordingId: string) => ['courses', 'recording', recordingId] as const,
    recordingComments: (recordingId: string) => ['courses', 'recording-comments', recordingId] as const,
    weekQuiz: (weekId: string) => ['courses', 'week-quiz', weekId] as const,
    quizAttempts: (quizId: string) => ['courses', 'quiz-attempts', quizId] as const,
    resources: (courseId: string) => ['courses', 'resources', courseId] as const,
    resource: (resourceId: string) => ['courses', 'resource', resourceId] as const,
    offering: (offeringId: string) => ['courses', 'offering', offeringId] as const,
    schedule: (offeringId: string) => ['courses', 'schedule', offeringId] as const,
    attendanceWindow: (offeringId: string) => ['courses', 'attendance-window', offeringId] as const,
  },
} as const;
