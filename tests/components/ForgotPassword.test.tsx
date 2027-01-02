import { act, fireEvent, render, screen } from '@testing-library/react-native';
import React from 'react';

import ForgotPasswordScreen from '@/app/(auth)/forgot-password';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { apiPost } from '@/services/api/client';

const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockReplace }),
  useLocalSearchParams: () => ({ email: 'abel@aau.edu.et' }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@/services/api/client', () => ({ apiPost: jest.fn() }));

const press = (title: string) => act(async () => { fireEvent.press(screen.getByText(title)); });
const type = (label: string, text: string) => fireEvent.changeText(screen.getByLabelText(label), text);

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(apiPost).mockResolvedValue({ message: 'ok' });
});

async function reachCodeStep() {
  render(<ThemeProvider><ForgotPasswordScreen /></ThemeProvider>);
  await press('Send Code');
}

it('emails a code, then sets the new password and goes back to sign in', async () => {
  await reachCodeStep();
  expect(apiPost).toHaveBeenCalledWith('/auth/password-reset', { email: 'abel@aau.edu.et' });

  type('Code from the email', '482 913');
  type('New Password', 'new-password');
  await press('Change Password');
  expect(apiPost).toHaveBeenLastCalledWith('/auth/password-reset/confirm', {
    email: 'abel@aau.edu.et', code: '482913', new_password: 'new-password',
  });

  expect(screen.getByText('Password changed')).toBeTruthy();
  await press('Back to Sign In');
  expect(mockReplace).toHaveBeenCalledWith('/(auth)/login');
});

it('checks the code and password before sending them', async () => {
  await reachCodeStep();
  type('Code from the email', '12');
  type('New Password', 'abc');
  await press('Change Password');

  expect(screen.getByText('Enter the code from the email')).toBeTruthy();
  expect(screen.getByText('Min 6 characters')).toBeTruthy();
  expect(apiPost).toHaveBeenCalledTimes(1);
});

it.each([
  [{ status: 400, message: 'That code is wrong or has expired.' }, 'That code is wrong or has expired.'],
  [{ status: 429, message: 'Too many requests, slow down.' }, 'Too many wrong codes. Wait 15 minutes, then ask for a new code.'],
])('explains a refused code and keeps what was typed', async (error, shown) => {
  await reachCodeStep();
  type('Code from the email', '000000');
  type('New Password', 'new-password');
  jest.mocked(apiPost).mockRejectedValueOnce(error);
  await press('Change Password');

  expect(screen.getByText(shown)).toBeTruthy();
  expect(screen.getByLabelText('New Password').props.value).toBe('new-password');
});

it('stays on the email step when the code could not be sent', async () => {
  jest.mocked(apiPost).mockRejectedValueOnce({ status: 503, message: 'Password reset is not available right now.' });
  await reachCodeStep();
  expect(screen.getByText('Password reset is not available right now.')).toBeTruthy();
  expect(screen.getByText('Send Code')).toBeTruthy();
});
