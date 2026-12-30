import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import NotFoundScreen from '@/app/+not-found';
import AutoShuffleScreen from '@/app/(main)/(admin)/auto-shuffle';
import FamilyDetailScreen from '@/app/(main)/(admin)/families/[id]';
import CompleteProfileScreen from '@/app/(onboarding)/complete-profile';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getFamily, getFamilyMembers } from '@/services/families';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
  useLocalSearchParams: () => ({ id: 'fam-1' }),
  Stack: { Screen: () => null },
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
  useAuth: () => ({ token: 'admin-tok', markProfileComplete: jest.fn() }),
}));

jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: jest.fn() }),
}));

jest.mock('@/services/families', () => ({
  getFamily: jest.fn(),
  getFamilyMembers: jest.fn(),
  autoShufflePreview: jest.fn(),
  autoShuffleCommit: jest.fn(),
  listAllStudents: jest.fn(),
}));

jest.mock('@/services/profile', () => ({
  updateMyProfile: jest.fn(),
}));

jest.mock('@/components/forms/CompleteProfileForm', () => ({
  __esModule: true,
  default: () => null,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('Track L admin tools, onboarding & 404 UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('NotFoundScreen renders EmptyState and navigates home', () => {
    const view = wrap(<NotFoundScreen />);
    expect(view.getByText('Screen not found')).toBeTruthy();
    fireEvent.press(view.getByText('Go to home screen'));
    expect(mockReplace).toHaveBeenCalledWith('/');
  });

  it('FamilyDetailScreen shows skeleton, LoadError retry, and StatusBadge roles', async () => {
    let rejectFam: (e: any) => void;
    jest.mocked(getFamily).mockImplementationOnce(
      () => new Promise((_, rej) => { rejectFam = rej; }),
    );
    jest.mocked(getFamilyMembers).mockResolvedValueOnce({ items: [] } as any);

    const view = wrap(<FamilyDetailScreen />);
    expect(view.getByLabelText('Loading')).toBeTruthy();

    rejectFam!(new Error('Family load failed'));
    await waitFor(() => expect(view.getByText('Family load failed')).toBeTruthy());

    jest.mocked(getFamily).mockResolvedValueOnce({
      family: { id: 'fam-1', code: 'F-01', name: 'St. Mary' },
    } as any);
    jest.mocked(getFamilyMembers).mockResolvedValueOnce({
      items: [{ student_id: 's1', student_full_name: 'Hanna Tesfaye', role: 'mother' }],
    } as any);

    fireEvent.press(view.getByText('Try again'));
    await waitFor(() => expect(view.getByText('Hanna Tesfaye')).toBeTruthy());
    expect(view.getByText('Mother')).toBeTruthy();
  });

  it('AutoShuffleScreen renders ProfessionalHeader and preview action', () => {
    const view = wrap(<AutoShuffleScreen />);
    expect(view.getByText('Auto-Shuffle Families')).toBeTruthy();
    expect(view.getByText('1. Preview Auto-Shuffle')).toBeTruthy();
  });

  it('CompleteProfileScreen renders hero cleanly and unmounts without leaking', () => {
    const view = wrap(<CompleteProfileScreen />);
    expect(view.getByText('Complete Your Profile')).toBeTruthy();
    view.unmount();
  });
});
