import React from 'react';
import { render } from '@testing-library/react-native';
import AllocationPreviewScreen from '@/app/(main)/(admin)/allocation-preview';
import { getLeaderCandidates, listAllUnassignedStudents } from '@/services/families';

jest.mock('expo-router', () => ({
  useRouter: () => ({ back: jest.fn(), push: jest.fn() }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'admin-token' }) }));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      bg: '#000', surfaceDepth: '#111', borderSubtle: '#333', charcoal: '#fff', accent: '#aaa',
      primary: '#080', textSubtle: '#aaa', textMuted: '#888',
    },
  }),
}));
const mockShow = jest.fn();
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: mockShow }) }));
jest.mock('@/theme/spacing', () => ({ spacing: { 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 10: 40 } }));
jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Typography', () => ({
  Typography: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/primitives/Button', () => ({ title }: any) => {
  const { Text } = require('react-native');
  return <Text>{title}</Text>;
});
jest.mock('@/services/families', () => ({
  listAllUnassignedStudents: jest.fn(),
  getLeaderCandidates: jest.fn(),
  previewAllocation: jest.fn(),
  commitAllocation: jest.fn(),
}));

const mockListAllUnassignedStudents = jest.mocked(listAllUnassignedStudents);
const mockGetLeaderCandidates = jest.mocked(getLeaderCandidates);

describe('AllocationPreviewScreen', () => {
  beforeEach(() => {
    mockListAllUnassignedStudents.mockResolvedValue([
      {
        id: 'student-year-3',
        full_name: 'Unassigned Year 3 Student',
        department: 'Computer Science',
        academic_year: null,
        batch_year: 2017,
        year_of_study: 3,
      },
    ]);
    mockGetLeaderCandidates.mockResolvedValue({ mothers: [], fathers: [], apostles: [] });
  });

  it('shows unassigned students regardless of year of study', async () => {
    const screen = render(<AllocationPreviewScreen />);

    expect(await screen.findByText('Unassigned Year 3 Student')).toBeTruthy();
    expect(screen.getByText('1. Select Unassigned Students')).toBeTruthy();
    expect(mockListAllUnassignedStudents).toHaveBeenCalledWith('admin-token', undefined);
  });
});
