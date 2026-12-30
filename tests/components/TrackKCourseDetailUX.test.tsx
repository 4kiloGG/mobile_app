import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import CourseAttendanceHistoryScreen from '@/app/(main)/hub/courses/attendance-history';
import CourseOfferingDetailScreen from '@/app/(main)/hub/courses/offering-detail';
import OfferingPickerScreen from '@/app/(main)/hub/courses/offering-picker';
import CourseResourceDetailScreen from '@/app/(main)/hub/courses/resource-detail';
import CourseSessionDetailScreen from '@/app/(main)/hub/courses/session-detail';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useCourseResource } from '@/hooks/useCourseResource';
import { getCourseOfferings } from '@/services/courses';

const mockPush = jest.fn();
const mockBack = jest.fn();
const mockSetOffering = jest.fn();
const mockRefreshSchedule = jest.fn(() => Promise.resolve());
const mockRefreshOffering = jest.fn(() => Promise.resolve());
const mockRefreshResource = jest.fn(() => Promise.resolve());

let mockParams: Record<string, string> = {};
let mockCourseCtx: any;
let mockResourceHook: any;

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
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

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok' }),
}));

jest.mock('@/contexts/CourseContext', () => ({
  useCourseContext: () => mockCourseCtx,
}));

jest.mock('@/hooks/useCourseResource', () => ({
  useCourseResource: jest.fn(),
}));

jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(),
}));

jest.mock('@/app/(main)/hub/courses/components/AttendanceWindowCard', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/app/(main)/hub/courses/components/WeeklyModulesList', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track K student course detail & sub-screens UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { courseId: 'c1', offeringId: 'o1', sessionId: 's1', resourceId: 'r1' };
    mockCourseCtx = {
      courseId: 'c1',
      offeringId: 'o1',
      setCourse: jest.fn(),
      setOffering: mockSetOffering,
      hydrated: true,
      offering: null,
      offeringLoading: false,
      offeringError: null,
      refreshOffering: mockRefreshOffering,
      scheduleLoading: false,
      scheduleError: null,
      refreshSchedule: mockRefreshSchedule,
      sessionMap: {},
      resources: [],
      weeklyModules: [],
      windowStatus: null,
      windowStatusSummary: '',
      windowStatusRange: '',
    };
    mockResourceHook = {
      resource: null,
      loading: false,
      error: null,
      refresh: mockRefreshResource,
    };
    jest.mocked(useCourseResource).mockImplementation(() => mockResourceHook);
  });

  it('CourseSessionDetailScreen shows skeleton, LoadError retry, and session details', () => {
    mockCourseCtx.scheduleLoading = true;
    const loadingView = wrap(<CourseSessionDetailScreen />);
    expect(loadingView.getByText('Session Detail')).toBeTruthy();
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockCourseCtx.scheduleLoading = false;
    mockCourseCtx.scheduleError = { message: 'Failed schedule' };
    const errView = wrap(<CourseSessionDetailScreen />);
    expect(errView.getByText('Failed schedule')).toBeTruthy();
    fireEvent.press(errView.getByText('Try again'));
    expect(mockRefreshSchedule).toHaveBeenCalledTimes(1);
    errView.unmount();

    mockCourseCtx.scheduleError = null;
    mockCourseCtx.sessionMap = {
      s1: {
        week: { week_number: 2, title: 'Foundations' },
        entry: {
          session: { session_title: 'Intro Talk', sequence_in_week: 1, is_final_segment: true },
          chapter: { title: 'Chapter 1', learning_objectives: ['Understand basics'] },
          blocks: [{ id: 'b1', block_type: 'lecture', heading: 'Overview', resources: [] }],
        },
      },
    };
    const view = wrap(<CourseSessionDetailScreen />);
    expect(view.getByText('Intro Talk')).toBeTruthy();
    expect(view.getByText('Final segment')).toBeTruthy();
    expect(view.getByText('lecture')).toBeTruthy();
  });

  it('CourseResourceDetailScreen shows skeleton and StatusBadge with action buttons', () => {
    mockResourceHook.loading = true;
    const loadingView = wrap(<CourseResourceDetailScreen />);
    expect(loadingView.getByText('Resource Detail')).toBeTruthy();
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockResourceHook = {
      ...mockResourceHook,
      loading: false,
      resource: {
        id: 'r1',
        title: 'Study Guide PDF',
        resource_type: 'pdf',
        url: 'https://example.com/guide.pdf',
        session_id: 's1',
      },
    };
    const view = wrap(<CourseResourceDetailScreen />);
    expect(view.getByText('Study Guide PDF')).toBeTruthy();
    expect(view.getByText('PDF')).toBeTruthy();
    expect(view.getByText('Open Resource')).toBeTruthy();
    fireEvent.press(view.getByText('View Session'));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(main)/hub/courses/session-detail',
      params: { offeringId: 'o1', sessionId: 's1', courseId: 'c1' },
    });
  });

  it('CourseOfferingDetailScreen shows LoadError retry and offering details', () => {
    mockCourseCtx.offeringError = { message: 'Schedule error' };
    const errView = wrap(<CourseOfferingDetailScreen />);
    expect(errView.getByText('Schedule error')).toBeTruthy();
    fireEvent.press(errView.getByText('Try again'));
    expect(mockRefreshOffering).toHaveBeenCalledTimes(1);
    errView.unmount();

    mockCourseCtx.offeringError = null;
    mockCourseCtx.offering = {
      id: 'o1',
      course_id: 'c1',
      label: 'Evening Cohort',
      meeting_day: 'Sunday',
      meeting_time: '18:00',
      timezone: 'Africa/Addis_Ababa',
      attendance_window_minutes: 30,
      release_offset_minutes: 0,
    };
    const view = wrap(<CourseOfferingDetailScreen />);
    expect(view.getAllByText('Evening Cohort').length).toBeGreaterThanOrEqual(1);
    expect(view.getByText('Sunday')).toBeTruthy();
  });

  it('OfferingPickerScreen shows EmptyState and selects an offering cleanly', async () => {
    jest.mocked(getCourseOfferings).mockResolvedValueOnce([]);
    const emptyView = wrap(<OfferingPickerScreen />);
    await waitFor(() => expect(emptyView.getByText('No schedules found')).toBeTruthy());
    emptyView.unmount();

    jest.mocked(getCourseOfferings).mockResolvedValueOnce([
      {
        id: 'o2',
        label: 'Weekend Group',
        meeting_day: 'Saturday',
        meeting_time: '09:00',
        timezone: 'Africa/Addis_Ababa',
      },
    ] as any);
    const view = wrap(<OfferingPickerScreen />);
    await waitFor(() => expect(view.getByText('Weekend Group')).toBeTruthy());
    fireEvent.press(view.getByLabelText('Weekend Group'));
    expect(mockSetOffering).toHaveBeenCalledWith('o2');
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('CourseAttendanceHistoryScreen shows skeleton and LoadError retry', () => {
    mockCourseCtx.scheduleLoading = true;
    const loadingView = wrap(<CourseAttendanceHistoryScreen />);
    expect(loadingView.getByText('Attendance History')).toBeTruthy();
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();
    loadingView.unmount();

    mockCourseCtx.scheduleLoading = false;
    mockCourseCtx.scheduleError = { message: 'History down' };
    const errView = wrap(<CourseAttendanceHistoryScreen />);
    expect(errView.getByText('History down')).toBeTruthy();
    fireEvent.press(errView.getByText('Try again'));
    expect(mockRefreshSchedule).toHaveBeenCalledTimes(1);
  });
});
