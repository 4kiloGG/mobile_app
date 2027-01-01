import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render as renderNode, waitFor } from '@testing-library/react-native';

import AdminCourseAttendance from '@/app/(main)/(admin)/courses/(course)/attendance';
import AdminCourseEnrollments from '@/app/(main)/(admin)/courses/(course)/enrollments';
import AdminCourseOverview from '@/app/(main)/(admin)/courses/(course)/overview';
import AdminCourseSettings from '@/app/(main)/(admin)/courses/(course)/settings';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getMarkingRoster } from '@/services/attendance';
import {
  getCourseDetail,
  getCourseOfferings,
  listEnrollments,
  updateCourse,
} from '@/services/courses';

const render = (node: React.ReactElement) =>
  renderNode(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));

let mockRole = 'admin';
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'admin-tok', isAdmin: mockRole === 'admin', user: { role: mockRole } }),
}));
jest.mock('@/services/attendance', () => ({ getMarkingRoster: jest.fn() }));

jest.mock('@/contexts/AdminCourseContext', () => ({
  useAdminCourse: () => ({ courseId: 'c-1' }),
}));

jest.mock('@/services/course-runs', () => ({ listCourseRuns: jest.fn(async () => []) }));

jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(),
  createCourseOffering: jest.fn(),
  updateCourseOffering: jest.fn(),
  listEnrollments: jest.fn(),
  enrollStudents: jest.fn(),
  removeEnrollment: jest.fn(),
  getOfferingSchedule: jest.fn(),
  getCourseDetail: jest.fn(),
  updateCourse: jest.fn(),
}));

jest.mock('@/app/(main)/hub/courses/components/OfferingSummaryCard', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/admin/OfferingForm', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/QRCodeGenerator', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/ManualAttendanceForm', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/composite/attendance/AttendanceRecordList', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track J admin course inner tabs UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRole = 'admin';
  });

  it('AdminCourseOverview shows skeleton, LoadError retry, and EmptyState', async () => {
    let rejectOfferings: (e: any) => void;
    jest.mocked(getCourseOfferings).mockImplementationOnce(
      () => new Promise((_, rej) => { rejectOfferings = rej; }),
    );

    const view = wrap(<AdminCourseOverview />);
    expect(view.getByLabelText('Loading')).toBeTruthy();

    rejectOfferings!(new Error('Offerings down'));
    await waitFor(() => expect(view.getByText('Offerings down')).toBeTruthy());

    jest.mocked(getCourseOfferings).mockResolvedValueOnce([]);
    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('No offerings yet')).toBeTruthy());
  });

  it('AdminCourseEnrollments filters via SearchBar and shows empty/error states', async () => {
    jest.mocked(listEnrollments).mockResolvedValueOnce({
      items: [
        { id: 'e1', student_id: 's1', student_name: 'Sara Alemu', member_id: 'GG-2016-0001' },
        { id: 'e2', student_id: 's2', student_name: 'Dawit Bekele', member_id: 'GG-2016-0002' },
      ],
    } as any);

    const view = wrap(<AdminCourseEnrollments />);
    await waitFor(() => expect(view.getByText('Sara Alemu')).toBeTruthy());
    expect(view.getByText('Dawit Bekele')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search enrolled students'), 'dawit');
    expect(view.queryByText('Sara Alemu')).toBeNull();
    expect(view.getByText('Dawit Bekele')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search enrolled students'), 'nobody');
    expect(view.getByText('No matching students')).toBeTruthy();
    view.unmount();

    jest.mocked(listEnrollments).mockRejectedValueOnce(new Error('Enrollments failed'));
    const errView = wrap(<AdminCourseEnrollments />);
    await waitFor(() => expect(errView.getByText('Enrollments failed')).toBeTruthy());
  });

  it('AdminCourseAttendance shows EmptyState when empty and accessible tab chips when loaded', async () => {
    jest.mocked(getCourseOfferings).mockResolvedValueOnce([]);
    const emptyView = wrap(<AdminCourseAttendance />);
    await waitFor(() => expect(emptyView.getByText('No offerings yet')).toBeTruthy());
    emptyView.unmount();

    jest.mocked(getCourseOfferings).mockResolvedValueOnce([
      { id: 'off-1', code: 'OFF-1', label: 'Morning Cohort' },
    ] as any);
    jest.mocked(getMarkingRoster).mockResolvedValueOnce({ students: [], weeks: [{ id: 'w1', week_number: 1 }] });

    // A QR moderator sees the weeks and may mark by hand, like the other staff.
    mockRole = 'qr-moderator';
    const loadedView = wrap(<AdminCourseAttendance />);
    await waitFor(() => expect(loadedView.getByText('Week 1')).toBeTruthy());
    expect(loadedView.getAllByRole('tab')).toHaveLength(2);
    expect(loadedView.getByText('Manual Attendance')).toBeTruthy();
  });

  it('AdminCourseSettings shows LoadError retry and saves updated course title', async () => {
    jest.mocked(getCourseDetail).mockRejectedValueOnce(new Error('Cannot load course'));
    const view = wrap(<AdminCourseSettings />);
    await waitFor(() => expect(view.getByText('Cannot load course')).toBeTruthy());

    jest.mocked(getCourseDetail).mockResolvedValueOnce({
      course: { id: 'c-1', title: 'Apologetics', description: 'Intro' },
    } as any);
    jest.mocked(updateCourse).mockResolvedValueOnce({} as any);

    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByDisplayValue('Apologetics')).toBeTruthy());

    fireEvent.changeText(view.getByLabelText('Course title'), 'Apologetics II');
    fireEvent.press(view.getByText('Save'));
    await waitFor(() =>
      expect(updateCourse).toHaveBeenCalledWith('admin-tok', 'c-1', {
        title: 'Apologetics II',
        description: 'Intro',
        cover_image_url: undefined,
      }),
    );
  });
});
