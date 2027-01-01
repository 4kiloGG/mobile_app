import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { useAuthGate } from '@/hooks/useAuthGate';
import HubScreen from '@/app/(main)/hub/index';
import YearlyWrapScreen from '@/app/(main)/hub/yearly-wrap';
import AdminGraduationScreen from '@/app/(main)/(admin)/graduation';
import {
  getGraduationSettings,
  getMyYearlyWrap,
  listEligibleForGraduation,
  runGraduation,
} from '@/services/graduation';
import { listAllStudents } from '@/services/families';
import { getMyProfile } from '@/services/profile';

const mockReplace = jest.fn();
const mockPush = jest.fn();
let mockAuthState: any = {
  token: 'tok',
  user: { id: 'u-1', token: 'tok', role: 'student', profileComplete: false, accountStatus: 'graduated' },
  loading: false,
  isGraduated: true,
  isAuthenticated: true,
  signOut: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace, push: mockPush }),
  useSegments: () => ['(main)', 'hub'],
  usePathname: () => '/hub',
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
  useAuth: () => mockAuthState,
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
jest.mock('@/components/primitives/Button', () => ({ title, onPress, disabled }: any) => {
  const { TouchableOpacity, Text } = require('react-native');
  return (
    <TouchableOpacity onPress={onPress} disabled={disabled} accessibilityState={{ disabled: !!disabled }}>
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
jest.mock('@/services/graduation', () => ({
  getGraduationSettings: jest.fn(),
  updateGraduationSettings: jest.fn(),
  listEligibleForGraduation: jest.fn(),
  runGraduation: jest.fn(),
  reinstateStudent: jest.fn(),
  getMyYearlyWrap: jest.fn(),
}));
jest.mock('@/services/families', () => ({
  listAllStudents: jest.fn(),
}));

function GateHarness() {
  useAuthGate();
  return null;
}

describe('Graduation UI & Gate', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthState = {
      token: 'tok',
      user: { id: 'u-1', token: 'tok', role: 'student', profileComplete: false, accountStatus: 'graduated' },
      loading: false,
      isGraduated: true,
      isAuthenticated: true,
      signOut: jest.fn(),
    };
  });

  it('useAuthGate keeps graduated users in main without bouncing to pending or onboarding', () => {
    render(<GateHarness />);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('HubScreen shows graduated read-only banner and yearly wrap, hides QR and Edit Profile', async () => {
    (getMyProfile as jest.Mock).mockResolvedValueOnce({
      profile: {
        user_id: 'u-1',
        first_name: 'Abel',
        last_name: 'Grad',
        account_verified: 'graduated',
        graduated_ec_year: 2018,
        batch_year: 2014,
      },
      profile_complete: true,
    });

    const { queryByText, queryByLabelText, findByText } = render(<HubScreen />);
    expect(await findByText('Graduated · Read-Only')).toBeTruthy();
    expect(await findByText(/Graduated in 2018 E.C./)).toBeTruthy();
    expect(queryByText('Yearly Wrap & History')).toBeTruthy();
    expect(queryByLabelText('Open QR scanner')).toBeNull();
    expect(queryByText('Edit Profile')).toBeNull();
  });

  it('YearlyWrapScreen renders totals, per-year summary, family and batch history', async () => {
    (getMyYearlyWrap as jest.Mock).mockResolvedValueOnce({
      student_id: 's-1',
      full_name: 'Abel Grad',
      batch_year: 2014,
      year_of_study: 6,
      account_status: 'graduated',
      graduated_ec_year: 2018,
      available_ec_years: [2018],
      totals: {
        courses_taken: 2,
        courses_completed: 1,
        course_sessions_present: 5,
        events_attended: 3,
      },
      years: [
        {
          ec_year: 2018,
          courses_taken: 2,
          courses_completed: 1,
          course_sessions_present: 5,
          course_sessions_held: 6,
          events_attended: 3,
          courses: [{ course_id: 'c-1', run_id: 'r-1', title: 'Bible Basics', completed_at: '2026-01-01T00:00:00Z', sessions_present: 5, sessions_held: 6 }],
          events: [{ event_id: 'e-1', title: 'Autumn Fellowship', timestamp: '2026-01-02T00:00:00Z' }],
        },
      ],
      families: [{ family_id: 'f-1', code: 'F01', name: 'Faith', role: 'member', joined_at: null, left_at: null }],
      batch_history: [{ id: 'bh-1', student_id: 's-1', from_batch_year: null, to_batch_year: 2014, reason: 'backfill', created_at: '2026-01-01T00:00:00Z' }],
    });

    const { findByText } = render(<YearlyWrapScreen />);
    expect(await findByText('Bible Basics')).toBeTruthy();
    expect(await findByText('Autumn Fellowship')).toBeTruthy();
    expect(await findByText('F01 · Faith (member)')).toBeTruthy();
    expect(await findByText('Batch 2014')).toBeTruthy();
  });

  it('AdminGraduationScreen lists eligible students and runs graduation', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (getGraduationSettings as jest.Mock).mockResolvedValue({ program_length_years: 5 });
    (listEligibleForGraduation as jest.Mock).mockResolvedValue({
      ec_year: 2019,
      program_length_years: 5,
      items: [
        {
          student_id: 's-senior',
          full_name: 'Dawit Senior',
          batch_year: 2015,
          year_of_study: 5,
          account_status: 'active',
        },
      ],
    });
    (listAllStudents as jest.Mock).mockResolvedValue([]);
    (runGraduation as jest.Mock).mockResolvedValue({
      ec_year: 2019,
      graduated_count: 1,
      graduated_student_ids: ['s-senior'],
      skipped_student_ids: [],
    });

    const { findByText, getByText } = render(<AdminGraduationScreen />);
    expect(await findByText('Dawit Senior')).toBeTruthy();
    fireEvent.press(getByText('Graduate All Eligible'));

    await waitFor(() => {
      expect(runGraduation).toHaveBeenCalledWith('tok', {});
    });
    alertSpy.mockRestore();
  });
});
