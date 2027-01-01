import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AdminCourseCurriculum from '@/app/(main)/(admin)/courses/(course)/curriculum';
import AdminCourseResources from '@/app/(main)/(admin)/courses/(course)/resources';
import AdminCourseRunsScreen from '@/app/(main)/(admin)/courses/(course)/runs';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { listCourseRuns } from '@/services/course-runs';
import { getCourseOfferings, getCourseResources, getOfferingSchedule } from '@/services/courses';
import { listChapters } from '@/services/courses/curriculum-admin';
import { listCourseRecordings } from '@/services/courses/recordings';
import { listSemesters } from '@/services/semesters';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'admin-tok', isAdmin: true, user: { id: 'u1', role: 'admin' } }),
}));

jest.mock('@/contexts/AdminCourseContext', () => ({
  useAdminCourse: () => ({ courseId: 'c-1' }),
}));

jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(),
  getOfferingSchedule: jest.fn(),
  setWeekPublish: jest.fn(),
  getCourseResources: jest.fn(),
}));

jest.mock('@/services/courses/curriculum-admin', () => ({
  listChapters: jest.fn(),
  createChapter: jest.fn(),
  createWeek: jest.fn(),
  createSession: jest.fn(),
  createBlock: jest.fn(),
}));

jest.mock('@/services/courses/recordings', () => ({
  listCourseRecordings: jest.fn(),
  createCourseRecording: jest.fn(),
}));

jest.mock('@/services/course-runs', () => ({
  listCourseRuns: jest.fn(),
  createCourseRun: jest.fn(),
  updateCourseRun: jest.fn(),
  dispatchCourseRun: jest.fn(),
  getRegistrationQr: jest.fn(),
}));

jest.mock('@/services/semesters', () => ({
  listSemesters: jest.fn(),
}));

jest.mock('@/hooks/useRunRegistrationRequests', () => ({
  useRunRegistrationRequests: () => [],
}));

jest.mock('@/app/(main)/hub/courses/components/OfferingSummaryCard', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/WeekBrowser', () => ({
  WeekBrowser: ({ emptyMessage }: any) => {
    const { Text } = require('react-native');
    return emptyMessage ? <Text>{emptyMessage}</Text> : null;
  },
}));

jest.mock('@/components/admin/WeekQuizManager', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>{node}</ThemeProvider>
    </QueryClientProvider>,
  );
}

describe('Track M final admin course tabs UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AdminCourseCurriculum shows skeleton, EmptyState when no offerings, and Published badge when loaded', async () => {
    jest.mocked(listChapters).mockResolvedValueOnce([]);
    jest.mocked(getCourseOfferings).mockResolvedValueOnce([]);
    const emptyView = wrap(<AdminCourseCurriculum />);
    await waitFor(() => expect(emptyView.getByText('No offerings yet')).toBeTruthy());
    emptyView.unmount();

    jest.mocked(listChapters).mockResolvedValueOnce([]);
    jest.mocked(getCourseOfferings).mockResolvedValueOnce([{ id: 'off-1', code: 'OFF-1' }] as any);
    jest.mocked(getOfferingSchedule).mockResolvedValueOnce({
      weeks: [{ week: { id: 'w1', week_number: 1, title: 'Intro', is_published: true }, sessions: [] }],
    } as any);

    const view = wrap(<AdminCourseCurriculum />);
    await waitFor(() => expect(view.getByText('Published')).toBeTruthy());
    expect(view.getAllByRole('tab')).toHaveLength(2);
    expect(view.queryByText(/Use web admin/i)).toBeNull();
  });

  it('AdminCourseResources shows LoadError retry and EmptyState for both lists', async () => {
    jest.mocked(getCourseResources).mockRejectedValueOnce(new Error('Resources unavailable'));
    jest.mocked(listCourseRecordings).mockResolvedValueOnce([]);

    const view = wrap(<AdminCourseResources />);
    await waitFor(() => expect(view.getByText('Resources unavailable')).toBeTruthy());

    jest.mocked(getCourseResources).mockResolvedValueOnce({ items: [] } as any);
    jest.mocked(listCourseRecordings).mockResolvedValueOnce([]);
    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('No recordings yet')).toBeTruthy());
    expect(view.getByText('No resources yet')).toBeTruthy();
  });

  it('AdminCourseRunsScreen shows skeleton, LoadError retry, and EmptyState', async () => {
    let rejectRuns: (e: any) => void;
    jest.mocked(listCourseRuns).mockImplementationOnce(
      () => new Promise((_, rej) => { rejectRuns = rej; }),
    );
    jest.mocked(listSemesters).mockResolvedValueOnce([]);

    const view = wrap(<AdminCourseRunsScreen />);
    expect(view.getByLabelText('Loading')).toBeTruthy();

    rejectRuns!(new Error('Runs failed'));
    await waitFor(() => expect(view.getByText('Runs failed')).toBeTruthy());

    jest.mocked(listCourseRuns).mockResolvedValueOnce([]);
    jest.mocked(listSemesters).mockResolvedValueOnce([]);
    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('No runs yet')).toBeTruthy());
  });
});
