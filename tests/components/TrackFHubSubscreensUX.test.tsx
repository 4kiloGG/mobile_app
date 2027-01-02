import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import MyFamilyScreen from '@/app/(main)/hub/my-family';
import ScorecardScreen from '@/app/(main)/hub/scorecard';
import YearlyWrapScreen from '@/app/(main)/hub/yearly-wrap';
import RepeatRequestScreen from '@/app/(main)/more/settings/repeat-request';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getMyScorecard } from '@/services/attendance-analytics';
import { getMyFamily, leaderDecideLeaveRequest, listLeaveRequests } from '@/services/families';
import { getMyYearlyWrap } from '@/services/graduation';
import { getMyProfile } from '@/services/profile';
import { listMyRepeatRequests } from '@/services/repeat-requests';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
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
  useAuth: () => ({ token: 'tok', isGraduated: false, user: { id: 'me' } }),
}));

jest.mock('@/services/families', () => ({
  getMyFamily: jest.fn(),
  listLeaveRequests: jest.fn(),
  createLeaveRequest: jest.fn(),
  cancelLeaveRequest: jest.fn(),
  leaderDecideLeaveRequest: jest.fn(),
}));

jest.mock('@/services/attendance-analytics', () => ({
  getMyScorecard: jest.fn(),
}));

jest.mock('@/services/graduation', () => ({
  getMyYearlyWrap: jest.fn(),
}));

jest.mock('@/services/profile', () => ({
  getMyProfile: jest.fn(),
}));

jest.mock('@/services/repeat-requests', () => ({
  listMyRepeatRequests: jest.fn(),
  createRepeatRequest: jest.fn(),
  cancelRepeatRequest: jest.fn(),
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track F hub sub-screens UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const leaveFrom = (over: object) => ({
    id: 'r1', family_id: 'fam-1', requested_by: 'sara', student_name: 'Sara Ali', description: 'Moving',
    father_approved: false, mother_approved: false, admin_approved: false, ...over,
  });

  it('a mother answers a leave request from her family', async () => {
    jest.mocked(getMyFamily).mockResolvedValue({ family: { id: 'fam-1', code: 'F-01' }, members: [], my_role: 'mother' } as any);
    jest.mocked(listLeaveRequests)
      .mockResolvedValueOnce({ items: [leaveFrom({}), leaveFrom({ id: 'r2', family_id: 'other', student_name: 'Abel Bekele' })] } as any)
      .mockResolvedValue({ items: [leaveFrom({ mother_answered_at: '2027-01-02T09:00:00Z' })] } as any);
    const screen = wrap(<MyFamilyScreen />);

    fireEvent.press(await screen.findByLabelText('Decline Sara Ali leaving'));

    await screen.findByText('You declined');
    expect(leaderDecideLeaveRequest).toHaveBeenCalledWith('tok', 'r1', { approve: false });
    expect(screen.queryByText(/Abel Bekele/)).toBeNull();
    expect(screen.queryByLabelText('Decline Sara Ali leaving')).toBeNull();
  });

  it('a member who is not a father or mother gets no requests to answer', async () => {
    jest.mocked(getMyFamily).mockResolvedValue({ family: { id: 'fam-1', code: 'F-01' }, members: [], my_role: 'child' } as any);
    jest.mocked(listLeaveRequests).mockResolvedValue({ items: [leaveFrom({})] } as any);
    const screen = wrap(<MyFamilyScreen />);

    await screen.findByText('Request to leave');
    expect(screen.queryByText(/asks to leave/)).toBeNull();
  });

  it('a family leader sees only their own leave request as theirs', async () => {
    const family = { family: { id: 'fam-1', code: 'F-01', name: 'St. George' }, members: [] } as any;
    const request = { id: 'r1', father_approved: false, mother_approved: false, admin_approved: false };
    jest.mocked(getMyFamily).mockResolvedValue(family);

    jest.mocked(listLeaveRequests).mockResolvedValueOnce({ items: [{ ...request, requested_by: 'a-member' }] } as any);
    const theirs = wrap(<MyFamilyScreen />);
    await waitFor(() => expect(theirs.getByText('Request to leave')).toBeTruthy());
    expect(theirs.queryByText('Leave request pending')).toBeNull();
    theirs.unmount();

    jest.mocked(listLeaveRequests).mockResolvedValueOnce({ items: [{ ...request, requested_by: 'me' }] } as any);
    const mine = wrap(<MyFamilyScreen />);
    await waitFor(() => expect(mine.getByText('Leave request pending')).toBeTruthy());
  });

  it('MyFamilyScreen renders EmptyState when unassigned and family details when assigned', async () => {
    jest.mocked(getMyFamily).mockResolvedValueOnce({ family: null, members: [] } as any);
    jest.mocked(listLeaveRequests).mockResolvedValueOnce({ items: [] } as any);

    const emptyView = wrap(<MyFamilyScreen />);
    await waitFor(() => expect(emptyView.getByText('No family yet')).toBeTruthy());
    fireEvent.press(emptyView.getByText('Request a Family'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/family-change-request');
    emptyView.unmount();

    jest.mocked(getMyFamily).mockResolvedValueOnce({
      family: { id: 'fam-1', code: 'F-01', name: 'St. George' },
      members: [
        { student_id: 's1', student_full_name: 'Abebe Kebede', role: 'father' },
        { student_id: 's2', student_full_name: 'Hanna Tesfaye', role: 'member' },
      ],
    } as any);
    jest.mocked(listLeaveRequests).mockResolvedValueOnce({ items: [] } as any);

    const filledView = wrap(<MyFamilyScreen />);
    await waitFor(() => expect(filledView.getByText('My Family')).toBeTruthy());
    expect(filledView.getByText('Abebe Kebede')).toBeTruthy();
    expect(filledView.getByText('Father')).toBeTruthy();
    expect(filledView.getByText('Member')).toBeTruthy();
    expect(filledView.getByText('Request Family Change')).toBeTruthy();
  });

  it('ScorecardScreen shows skeleton while loading and accessible year filter tabs once loaded', async () => {
    let resolveScorecard: (v: any) => void;
    jest.mocked(getMyScorecard).mockImplementationOnce(
      () => new Promise(res => { resolveScorecard = res; }),
    );

    const view = wrap(<ScorecardScreen />);
    expect(view.getByText('Attendance Scorecard')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveScorecard!({
      student_id: 's1',
      full_name: 'Sara Alemu',
      member_id: 'GG-2016-0001',
      batch_year: 2016,
      year_of_study: 3,
      account_status: 'active',
      available_ec_years: [2018, 2019],
      course_attendance: {
        courses_registered: 2,
        courses_completed: 1,
        sessions_present: 6,
        sessions_held: 8,
        attendance_rate_pct: 75,
        runs: [],
      },
      event_attendance: {
        events_attended: 4,
        events_held: 5,
        attendance_rate_pct: 80,
        events: [],
      },
    });

    await waitFor(() => expect(view.getByText('Course Attendance')).toBeTruthy());
    const tabs = view.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(view.getByText('75%')).toBeTruthy();
    expect(view.getByText('80%')).toBeTruthy();
  });

  it('YearlyWrapScreen shows skeleton while loading and EmptyState when no years exist', async () => {
    let resolveWrap: (v: any) => void;
    jest.mocked(getMyYearlyWrap).mockImplementationOnce(
      () => new Promise(res => { resolveWrap = res; }),
    );

    const view = wrap(<YearlyWrapScreen />);
    expect(view.getByText('Yearly Wrap & History')).toBeTruthy();
    expect(view.getByLabelText('Loading')).toBeTruthy();

    resolveWrap!({
      student_id: 's1',
      full_name: 'Sara Alemu',
      account_status: 'active',
      graduated_ec_year: null,
      member_id: 'GG-2016-0001',
      batch_year: 2016,
      year_of_study: 3,
      available_ec_years: [],
      totals: {
        courses_taken: 0,
        courses_completed: 0,
        course_sessions_present: 0,
        events_attended: 0,
      },
      years: [],
      families: [],
      batch_history: [],
    });

    await waitFor(() => expect(view.getByText('No history yet')).toBeTruthy());
  });

  it('RepeatRequestScreen renders header, current batch card, and EmptyState when history is empty', async () => {
    jest.mocked(getMyProfile).mockResolvedValueOnce({
      profile: {
        user_id: 'u1',
        batch_year: 2016,
        year_of_study: 3,
        academic_year: 2019,
      },
      profile_complete: true,
    } as any);
    jest.mocked(listMyRepeatRequests).mockResolvedValueOnce([]);

    const view = wrap(<RepeatRequestScreen />);
    await waitFor(() => expect(view.getByText('Repeat-Year Requests')).toBeTruthy());
    expect(view.getByText('Current Batch & Year')).toBeTruthy();
    expect(view.getByText('No repeat requests')).toBeTruthy();
  });
});
