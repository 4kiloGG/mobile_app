import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import EventsScreen from '@/app/(main)/events/index';
import HubScreen from '@/app/(main)/hub/index';
import HomeDashboard from '@/app/(main)/index';
import AttendanceScreen from '@/components/AttendanceScreen';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useEventsList } from '@/hooks/useEventsList';
import { useHomeData } from '@/hooks/useHomeData';
import { runDueEventReminders } from '@/services/events/eventsAdmin';
import { getMyProfile } from '@/services/profile';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
const mockSignOut = jest.fn();
let mockAuth: any = {
  token: 'tok',
  user: { id: 'u1', role: 'student', profileComplete: true, accountStatus: 'active' },
  isAdmin: false,
  isGraduated: false,
  signOut: mockSignOut,
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn() }),
}));
jest.mock('@react-navigation/native', () => ({
  useFocusEffect: () => {},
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
  useAuth: () => mockAuth,
}));
jest.mock('@/components/QRScanner', () => () => null);
jest.mock('@/hooks/useCourseRegistration', () => ({
  useCourseRegistration: () => ({ register: jest.fn() }),
}));
jest.mock('@/hooks/useEventsList');
jest.mock('@/hooks/useHomeData');
jest.mock('@/services/events/eventsAdmin', () => ({
  runDueEventReminders: jest.fn(),
}));
jest.mock('@/services/profile', () => ({
  getMyProfile: jest.fn(),
  getProfilePhotoSignedUrl: jest.fn(),
}));

const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { wrapper: QW } = queryWrapper();
  return (
    <ThemeProvider>
      <QW>{children}</QW>
    </ThemeProvider>
  );
};

describe('Track B student core UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuth = {
      token: 'tok',
      user: { id: 'u1', role: 'student', profileComplete: true, accountStatus: 'active' },
      isAdmin: false,
      isGraduated: false,
      signOut: mockSignOut,
    };
  });

  it('HomeDashboard renders accessible Quick Actions and routes on press', () => {
    jest.mocked(useHomeData).mockReturnValue({
      announcements: { items: [], loading: false, error: null, refresh: jest.fn() },
      events: { data: [], isLoading: false, error: null, refetch: jest.fn() },
      attendance: { data: null, isLoading: false, error: null, refetch: jest.fn() },
      firstName: 'Abebe',
      refreshing: false,
      refresh: jest.fn(),
    } as any);

    const view = render(<HomeDashboard />, { wrapper: Wrap });
    fireEvent.press(view.getByLabelText('Open my courses'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/my-courses');
    fireEvent.press(view.getByLabelText('Open announcements'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/announcements');
    fireEvent.press(view.getByLabelText('Open notifications'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/notifications');
    fireEvent.press(view.getByLabelText('Open attendance scorecard'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/scorecard');
  });

  it('HubScreen renders ProfessionalHeader, StatusBadge, and whole-card links (and gates graduates)', async () => {
    jest.mocked(getMyProfile).mockResolvedValue({
      profile: {
        user_id: 'u1',
        first_name: 'Hanna',
        last_name: 'Tesfaye',
        email: 'hanna@aau.edu.et',
        role: 'student',
        account_verified: 'active',
        batch_year: 2017,
        year_of_study: 3,
      } as any,
      profile_complete: true,
    });

    const view = render(<HubScreen />, { wrapper: Wrap });
    expect(await view.findByRole('header', { name: 'My Hub' })).toBeTruthy();
    expect(view.getByText('Complete')).toBeTruthy();
    fireEvent.press(view.getByLabelText('Open QR scanner'));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/attendance');

    fireEvent.press(view.getByLabelText(/My Courses/));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/my-courses');

    mockAuth = { ...mockAuth, isGraduated: true };
    const gradView = render(<HubScreen />, { wrapper: Wrap });
    expect(await gradView.findByText('Graduated · Read-Only')).toBeTruthy();
    expect(gradView.queryByLabelText('Open QR scanner')).toBeNull();
    expect(gradView.queryByLabelText(/Register for a Course/)).toBeNull();
  });

  it('EventsScreen uses FlatList with live search, clear recovery, and admin reminder trigger', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockAuth = { ...mockAuth, user: { ...mockAuth.user, role: 'admin' }, isAdmin: true };
    jest.mocked(runDueEventReminders).mockResolvedValueOnce({ sent_count: 2, items: [] });
    jest.mocked(useEventsList).mockReturnValue({
      items: [
        {
          id: 'e1',
          title: 'Bible Study Night',
          starts_at: '2027-01-05T15:00:00Z',
          location: 'Main Hall',
          description: 'Study of Psalms',
          attended: false,
        },
        {
          id: 'e2',
          title: 'Choir Rehearsal',
          starts_at: '2027-01-07T15:00:00Z',
          location: 'Chapel',
          description: 'Weekly practice',
          attended: true,
        },
      ],
      loading: false,
      refreshing: false,
      loadingMore: false,
      hasMore: false,
      isEmpty: false,
      error: null,
      refresh: jest.fn(),
      loadMore: jest.fn(),
    } as any);

    const view = render(<EventsScreen />, { wrapper: Wrap });
    expect(view.getByText('Bible Study Night')).toBeTruthy();
    expect(view.getByText('Choir Rehearsal')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search events'), 'chapel');
    expect(view.queryByText('Bible Study Night')).toBeNull();
    expect(view.getByText('Choir Rehearsal')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search events'), 'nonexistent');
    expect(view.getByText('No Matching Events')).toBeTruthy();
    fireEvent.press(view.getByText('Clear search'));
    expect(view.getByText('Bible Study Night')).toBeTruthy();

    await act(async () => {
      fireEvent.press(view.getByRole('button', { name: 'Send Due Reminders' }));
    });
    await waitFor(() => {
      expect(runDueEventReminders).toHaveBeenCalledWith('tok');
    });
    expect(alertSpy).toHaveBeenCalledWith('Event Reminders', 'Sent 2 reminder(s).');
    alertSpy.mockRestore();
  });

  it('AttendanceScreen renders accessible scanner trigger and updated QR guidance', () => {
    const onBack = jest.fn();
    const view = render(<AttendanceScreen onBack={onBack} />, { wrapper: Wrap });

    expect(view.getByRole('header', { name: 'Attendance' })).toBeTruthy();
    fireEvent.press(view.getByLabelText('Go back'));
    expect(onBack).toHaveBeenCalledTimes(1);

    const scanBtn = view.getByLabelText('Start scanning QR code');
    expect(scanBtn.props.accessibilityState).toEqual({ disabled: false, busy: false });
    expect(view.queryByText(/course:123/)).toBeNull();
    expect(view.getByText(/changes about every 20 seconds/)).toBeTruthy();
  });
});
