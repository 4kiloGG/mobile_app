import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { RefreshControl } from 'react-native';

import CourseHomeTab from '@/app/(main)/hub/courses/(course)/home';
import CoursesIndexRedirect from '@/app/(main)/hub/courses/index';
import CourseResourcesTab from '@/app/(main)/hub/courses/(course)/resources';
import EditProfileScreen from '@/app/(main)/more/settings/profile';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useCourseRecordings } from '@/hooks/useRecordings';
import { getCourseOfferings } from '@/services/courses';
import { getMyProfile } from '@/services/profile';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();
const mockRefreshSchedule = jest.fn(() => Promise.resolve());
const mockRefetchRecordings = jest.fn(() => Promise.resolve());
let mockCourseContext: any;
let mockRecordingsQuery: any;

let mockParams: Record<string, string>;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack, replace: mockReplace }),
  useLocalSearchParams: () => mockParams,
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));

jest.mock('expo-web-browser', () => ({
  openBrowserAsync: jest.fn(),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', isGraduated: false }),
}));

jest.mock('@/contexts/CourseContext', () => ({
  useCourseContext: () => mockCourseContext,
}));

jest.mock('@/hooks/useRecordings', () => ({
  useCourseRecordings: jest.fn(),
}));

jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(() => Promise.resolve([])),
}));

jest.mock('@/services/profile', () => ({
  getMyProfile: jest.fn(),
  updateMyProfile: jest.fn(),
  createTelegramLink: jest.fn(),
  unlinkTelegram: jest.fn(),
}));

jest.mock('@/components/forms/ProfilePhotoPicker', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/OfferingSummaryCard', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/AttendanceWindowCard', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/WeekBrowser', () => ({
  WeekBrowser: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/ResourceList', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track G profile & student course tabs UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { courseId: 'c1', offeringId: 'o1', title: 'Apologetics' };
    mockCourseContext = {
      courseId: 'c1',
      offeringId: 'o1',
      setCourse: jest.fn(),
      setOffering: jest.fn(),
      hydrated: true,
      offering: null,
      offeringLoading: false,
      scheduleLoading: false,
      scheduleError: null,
      refreshSchedule: mockRefreshSchedule,
      windowStatus: null,
      windowStatusSummary: '',
      windowStatusRange: '',
      weeklyModules: [],
      hasWeeks: false,
      resources: [],
      hasResources: false,
    };
    mockRecordingsQuery = {
      data: [],
      isLoading: false,
      isFetching: false,
      error: null,
      refetch: mockRefetchRecordings,
    };
    jest.mocked(useCourseRecordings).mockImplementation(() => mockRecordingsQuery);
  });

  it('says there are no class times yet, and finds one after a refresh', async () => {
    mockParams = { courseId: 'c1', title: 'Apologetics' };
    mockCourseContext.offeringId = null;
    const view = wrap(<CourseHomeTab />);
    expect(await view.findByText('No class times yet')).toBeTruthy();
    expect(view.queryByText('Choose class time')).toBeNull();

    jest.mocked(getCourseOfferings).mockResolvedValueOnce([{ id: 'o9' }] as any);
    fireEvent(view.UNSAFE_getByType(RefreshControl), 'refresh');
    await waitFor(() => expect(mockCourseContext.setOffering).toHaveBeenCalledWith('o9'));
  });

  it('lets the student choose when a course has several class times', async () => {
    mockParams = { courseId: 'c1', title: 'Apologetics' };
    mockCourseContext.offeringId = null;
    jest.mocked(getCourseOfferings).mockResolvedValueOnce([{ id: 'o1' }, { id: 'o2' }] as any);
    const view = wrap(<CourseHomeTab />);
    fireEvent.press(await view.findByText('Choose class time'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(main)/hub/courses/offering-picker',
      params: { courseId: 'c1' },
    });
  });

  it('keeps the course and its name when opening the course page', () => {
    mockParams = { courseId: 'c1', title: 'Apologetics' };
    wrap(<CoursesIndexRedirect />);
    expect(mockReplace).toHaveBeenCalledWith({
      pathname: '/(main)/hub/courses/(course)/home',
      params: { courseId: 'c1', title: 'Apologetics' },
    });
  });

  it('CourseHomeTab shows skeleton while loading, LoadError on error, and clean Attendance History card', () => {
    mockCourseContext.scheduleLoading = true;
    const loadingView = wrap(<CourseHomeTab />);
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockCourseContext.scheduleLoading = false;
    mockCourseContext.scheduleError = { message: 'Schedule unavailable' };
    const errView = wrap(<CourseHomeTab />);
    expect(errView.getByText('Schedule unavailable')).toBeTruthy();
    fireEvent.press(errView.getByText('Try again'));
    expect(mockRefreshSchedule).toHaveBeenCalledTimes(1);
    expect(errView.queryByText(/once the unified attendance flow/i)).toBeNull();

    fireEvent.press(errView.getByLabelText('Open attendance history'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(main)/hub/courses/attendance-history',
      params: { offeringId: 'o1' },
    });
  });

  it('CourseResourcesTab shows skeleton, empty state, and accessible recording cards', () => {
    mockRecordingsQuery = { ...mockRecordingsQuery, data: undefined, isLoading: true };
    const loadingView = wrap(<CourseResourcesTab />);
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockRecordingsQuery = { ...mockRecordingsQuery, data: [], isLoading: false };
    const emptyView = wrap(<CourseResourcesTab />);
    expect(emptyView.getByText('No recordings yet')).toBeTruthy();
    emptyView.unmount();

    mockRecordingsQuery = {
      ...mockRecordingsQuery,
      data: [
        {
          id: 'rec-1',
          title: 'Week 1 Audio',
          session_date: new Date('2026-12-10T00:00:00Z'),
        },
      ],
      isLoading: false,
    };
    const listView = wrap(<CourseResourcesTab />);
    fireEvent.press(listView.getByLabelText('Week 1 Audio'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(main)/hub/recording',
      params: { id: 'rec-1' },
    });
  });

  it('EditProfileScreen shows header, skeleton, LoadError retry, and Telegram StatusBadge', async () => {
    let rejectProfile: (err: any) => void;
    jest.mocked(getMyProfile).mockImplementationOnce(
      () => new Promise((_, rej) => { rejectProfile = rej; }),
    );

    const view = wrap(<EditProfileScreen />);
    expect(view.getByText('Edit Profile')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    rejectProfile!(new Error('Network down'));
    await waitFor(() => expect(view.getByText('Network down')).toBeTruthy());

    jest.mocked(getMyProfile).mockResolvedValueOnce({
      profile: {
        user_id: 'u1',
        first_name: 'Sara',
        last_name: 'Alemu',
        telegram_linked: true,
        telegram_username: 'sara_a',
        batch_year: 2016,
        member_id: 'GG-2016-0001',
      },
      profile_complete: true,
    } as any);

    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('Linked')).toBeTruthy());
    expect(view.getByText('Save Changes')).toBeTruthy();
  });
});
