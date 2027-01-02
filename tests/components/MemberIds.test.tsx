import React from 'react';
import { render } from '@testing-library/react-native';
import HubScreen from '@/app/(main)/hub/index';
import AdminStudentsScreen from '@/app/(main)/(admin)/students/index';
import YearlyWrapScreen from '@/app/(main)/hub/yearly-wrap';
import { getMyProfile } from '@/services/profile';
import { listStudents } from '@/services/families';
import { getMyYearlyWrap } from '@/services/graduation';
import { queryWrapper } from '../helpers/query';

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useFocusEffect: () => {},
}));
jest.mock('@react-navigation/native', () => ({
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
      danger: '#b91c1c',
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
jest.mock('@/components/primitives/TextField', () => (props: any) => {
  const { TextInput } = require('react-native');
  return <TextInput {...props} />;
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
jest.mock('@/services/families', () => ({
  listStudents: jest.fn(),
}));
jest.mock('@/services/graduation', () => ({
  getMyYearlyWrap: jest.fn(),
}));

describe('Member ID display alignment', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('HubScreen displays repeater member ID with current batch and year', async () => {
    (getMyProfile as jest.Mock).mockResolvedValueOnce({
      profile: {
        user_id: 'u-1',
        first_name: 'Abebe',
        last_name: 'Kebede',
        member_id: 'GG-2016-0042',
        batch_year: 2017,
        year_of_study: 4,
      },
      profile_complete: true,
    });

    const { findByText } = render(<HubScreen />);
    expect(await findByText('GG-2016-0042 · Batch 2017 · Year 4')).toBeTruthy();
  });

  it('AdminStudentsScreen renders member ID and search placeholder', async () => {
    (listStudents as jest.Mock).mockResolvedValueOnce({
      items: [
        {
          id: 's-1',
          member_id: 'GG-2016-0042',
          full_name: 'Abebe Kebede',
          department: 'engineering',
          batch_year: 2017,
          year_of_study: 4,
        },
      ],
      next_cursor: null,
    });

    const { findByText, getByPlaceholderText } = render(<AdminStudentsScreen />, { wrapper: queryWrapper().wrapper });
    expect(getByPlaceholderText('Search name or member ID')).toBeTruthy();
    expect(await findByText(/GG-2016-0042 · Batch 2017 · Year 4/)).toBeTruthy();
  });

  it('YearlyWrapScreen displays member ID with batch and year', async () => {
    (getMyYearlyWrap as jest.Mock).mockResolvedValueOnce({
      student_id: 's-1',
      member_id: 'GG-2016-0042',
      full_name: 'Abebe Kebede',
      batch_year: 2017,
      year_of_study: 4,
      account_status: 'active',
      available_ec_years: [],
      totals: { courses_taken: 0, courses_completed: 0, course_sessions_present: 0, events_attended: 0 },
      years: [],
      families: [],
      batch_history: [],
    });

    const { findByText } = render(<YearlyWrapScreen />);
    expect(await findByText('GG-2016-0042 · Batch 2017 · Year 4')).toBeTruthy();
  });
});
