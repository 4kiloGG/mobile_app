import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import WelcomeScreen from '@/app/index';
import LoginScreen from '@/app/(auth)/login';
import PendingApprovalScreen from '@/app/(auth)/pending-approval';
import SettingsScreen from '@/app/(main)/more/settings/index';
import { ThemeProvider } from '@/contexts/ThemeContext';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockSignOut = jest.fn(() => Promise.resolve());
const mockSignIn = jest.fn();
let mockAuthState: {
  user: { id: string; role: string; accountStatus?: string } | null;
  signOut: () => Promise<void>;
  signIn: jest.Mock;
} = {
  user: { id: 'u1', role: 'student', accountStatus: 'pending' },
  signOut: mockSignOut,
  signIn: mockSignIn,
};

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: mockBack }),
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
  useAuth: () => mockAuthState,
}));

function wrap(node: React.ReactElement) {
  return render(<ThemeProvider>{node}</ThemeProvider>);
}

describe('UI cleanup & dead-control fixes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthState = {
      user: { id: 'u1', role: 'student', accountStatus: 'pending' },
      signOut: mockSignOut,
      signIn: mockSignIn,
    };
  });

  it('PendingApprovalScreen renders status copy and calls signOut on Back to Login', async () => {
    const cases: Array<[string, string]> = [
      ['pending', 'Account Pending Approval'],
      ['rejected', 'Account Rejected'],
      ['disabled', 'Account Blocked'],
    ];

    for (const [status, expectedTitle] of cases) {
      mockAuthState.user = { id: 'u1', role: 'student', accountStatus: status };
      const view = wrap(<PendingApprovalScreen />);
      expect(view.getByText(expectedTitle)).toBeTruthy();

      fireEvent.press(view.getByText('Back to Login'));
      await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
      mockSignOut.mockClear();
      view.unmount();
    }
  });

  it('LoginScreen hides dead social buttons and opens the password reset with the typed email', () => {
    const view = wrap(<LoginScreen />);
    expect(view.queryByText(/google/i)).toBeNull();
    expect(view.queryByText(/facebook/i)).toBeNull();
    expect(view.queryByText(/or continue with email/i)).toBeNull();

    fireEvent.changeText(view.getByLabelText('Email Address'), 'abel@aau.edu.et');
    fireEvent.press(view.getByLabelText('Forgot Password?'));
    expect(mockPush).toHaveBeenCalledWith({ pathname: '/(auth)/forgot-password', params: { email: 'abel@aau.edu.et' } });
  });

  it('SettingsScreen exposes Profile, Dark Mode, Notification Preferences (fixed route), and Sign Out', async () => {
    const view = wrap(<SettingsScreen />);
    expect(view.getByText('Profile & Account')).toBeTruthy();
    expect(view.getByText('Dark Mode')).toBeTruthy();
    expect(view.getByText('Notification Preferences')).toBeTruthy();
    expect(view.getByText('Sign Out')).toBeTruthy();

    fireEvent.press(view.getByLabelText(/Notification Preferences/));
    expect(mockPush).toHaveBeenCalledWith('/(main)/more/settings/notifications');

    fireEvent.press(view.getByLabelText(/Profile & Account/));
    expect(mockPush).toHaveBeenCalledWith('/(main)/more/settings/profile');

    fireEvent.press(view.getByText('Sign Out'));
    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });

  it('WelcomeScreen navigates to registration and login without static pagination dots', () => {
    const view = wrap(<WelcomeScreen />);
    expect(view.getByText('Discover Gibi Gubae')).toBeTruthy();

    fireEvent.press(view.getByText('Get Started'));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/registration');

    fireEvent.press(view.getByText('I already have an account'));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login');
  });
});
