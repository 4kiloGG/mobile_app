import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import ScorecardScreen from '@/app/(main)/hub/scorecard';
import AdminAttendanceAnalyticsScreen from '@/app/(main)/(admin)/attendance-analytics';
import HubScreen from '@/app/(main)/hub/index';
import {
  getAttendanceOverview,
  getMyScorecard,
  getRunAttendanceAnalytics,
} from '@/services/attendance-analytics';
import { getMyProfile } from '@/services/profile';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: () => {},
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    token: 'tok',
    user: { id: 'u-1', token: 'tok', role: 'student', profileComplete: true, accountStatus: 'active' },
    isGraduated: false,
    signOut: jest.fn(),
  }),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      bg: '#fff',
      surface: '#fff',
      surfaceAlt: '#f5f5f5',
      borderSubtle: '#ddd',
      charcoal: '#111',
      textMuted: '#666',
      primary: '#0a5d47',
      primaryContrast: '#fff',
      accent: '#0a5d47',
      shadowTint: '#000',
    },
    spacing: { 2: 8, 3: 12, 4: 16, 5: 20 },
  }),
}));
jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Typography', () => ({
  Typography: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/primitives/Button', () => ({ title, onPress }: any) => {
  const { TouchableOpacity, Text } = require('react-native');
  return (
    <TouchableOpacity onPress={onPress}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});
jest.mock('@/components/composite/ProfileHeader', () => ({ title }: any) => {
  const { Text } = require('react-native');
  return <Text>{title}</Text>;
});
jest.mock('@/components/AttendanceScreen', () => () => null);
jest.mock('@/services/profile', () => ({
  getMyProfile: jest.fn(),
  getProfilePhotoSignedUrl: jest.fn(),
}));
jest.mock('@/services/attendance-analytics', () => ({
  getMyScorecard: jest.fn(),
  getAttendanceOverview: jest.fn(),
  getRunAttendanceAnalytics: jest.fn(),
}));

describe('Q30 Attendance Analytics & Scorecard UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('ScorecardScreen renders separate course and event sections and filters by year', async () => {
    (getMyScorecard as jest.Mock).mockResolvedValue({
      student_id: 's-1',
      member_id: 'GG-2016-0001',
      full_name: 'Zoe Alpha',
      batch_year: 2016,
      year_of_study: 4,
      account_status: 'active',
      available_ec_years: [2019, 2018],
      course_attendance: {
        courses_registered: 1,
        courses_completed: 0,
        sessions_present: 2,
        sessions_held: 2,
        attendance_rate_pct: 100,
        runs: [{
          run_id: 'r-1',
          course_id: 'c-1',
          course_title: 'Church History',
          ec_year: 2019,
          status: 'open',
          present_count: 2,
          week_count: 2,
          attendance_rate_pct: 100,
        }],
      },
      event_attendance: {
        events_attended: 1,
        events_held: 2,
        attendance_rate_pct: 50,
        events: [{ event_id: 'e-1', title: 'Autumn Gathering', timestamp: '2026-10-01T09:00:00Z', method: 'qr' }],
      },
    });

    const { findByText, getByText } = render(<ScorecardScreen />);
    expect(await findByText('Course Attendance')).toBeTruthy();
    expect(await findByText('Event Attendance')).toBeTruthy();
    expect(await findByText('Church History')).toBeTruthy();
    expect(await findByText('Autumn Gathering')).toBeTruthy();

    fireEvent.press(getByText('2019 E.C.'));
    await waitFor(() => {
      expect(getMyScorecard).toHaveBeenCalledWith('tok', 2019);
    });
  });

  it('AdminAttendanceAnalyticsScreen displays separate overviews and opens run breakdown', async () => {
    (getAttendanceOverview as jest.Mock).mockResolvedValue({
      ec_year: 2019,
      active_student_count: 10,
      course_totals: { total_runs: 1, total_registrations: 2, total_held_weeks: 2, total_checkins: 3 },
      event_totals: { total_events: 1, total_checkins: 5 },
      course_runs: [{
        run_id: 'r-1',
        course_id: 'c-1',
        course_title: 'Church History',
        ec_year: 2019,
        batch_year: 2016,
        status: 'open',
        registered_count: 2,
        held_weeks: 2,
        total_checkins: 3,
        average_attendance_rate_pct: 75,
      }],
      events: [{ event_id: 'e-1', title: 'Autumn Gathering', attendee_count: 5 }],
    });
    (getRunAttendanceAnalytics as jest.Mock).mockResolvedValueOnce({
      run_id: 'r-1',
      course_id: 'c-1',
      course_title: 'Church History',
      ec_year: 2019,
      batch_year: 2016,
      status: 'open',
      registered_count: 2,
      held_weeks: 2,
      total_checkins: 3,
      average_attendance_rate_pct: 75,
      weeks: [{ week_number: 1, present_count: 2, registered_count: 2, attendance_rate_pct: 100 }],
      students: [{ student_id: 's-1', student_name: 'Abel Beta', present_count: 1, held_count: 2, attendance_rate_pct: 50 }],
    });

    const { findByText, getByText } = render(<AdminAttendanceAnalyticsScreen />);
    expect(await findByText('Course Attendance Overview')).toBeTruthy();
    expect(await findByText('Events Attendance Overview')).toBeTruthy();
    fireEvent.press(getByText('Church History'));

    expect(await findByText('Abel Beta')).toBeTruthy();
    expect(getRunAttendanceAnalytics).toHaveBeenCalledWith('tok', 'r-1');
  });

  it('HubScreen shows Attendance Scorecard card instead of Coming Soon', async () => {
    (getMyProfile as jest.Mock).mockResolvedValueOnce({
      profile: { user_id: 'u-1', first_name: 'Zoe', batch_year: 2016, year_of_study: 4 },
      profile_complete: true,
    });

    const { findByText, queryByText } = render(<HubScreen />);
    expect(await findByText('Attendance Scorecard')).toBeTruthy();
    expect(queryByText('Coming Soon')).toBeNull();
  });
});
