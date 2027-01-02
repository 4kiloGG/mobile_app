import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import StudentAccountScreen from '@/app/(main)/(admin)/students/[id]';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { approveUser, changeRole, getAccount, setAccountEnabled } from '@/services/admin';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useLocalSearchParams: () => ({ id: 's1' }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'tok', user: { id: 'u-admin', role: 'admin' } }) }));
const mockToast = jest.fn();
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: mockToast }) }));
jest.mock('@/services/admin', () => ({
  getAccount: jest.fn(), changeRole: jest.fn(), setAccountEnabled: jest.fn(), approveUser: jest.fn(),
}));

const account = (over: object = {}): any => ({
  student_id: 's1', user_id: 'u1', full_name: 'Abel Bekele', email: 'abel@aau.edu.et', member_id: 'GG-2018-0001', batch_year: 2018,
  role: 'student', account_status: 'active', is_self: false, changes: [], ...over,
});
const open = async (over: object = {}) => {
  jest.mocked(getAccount).mockResolvedValue(account(over));
  const { wrapper: Query } = queryWrapper();
  render(<ThemeProvider><Query><StudentAccountScreen /></Query></ThemeProvider>);
  await screen.findByText('abel@aau.edu.et');
};
const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
/** Press a button of the last dialog. */
const answer = async (label: string) => {
  const buttons = alert.mock.calls.at(-1)![2]!;
  await act(async () => { buttons.find(b => b.text === label)!.onPress?.(); });
};

beforeEach(() => jest.clearAllMocks());

it('changes a role only after the admin confirms, and shows it in the log', async () => {
  await open();
  expect(screen.getByRole('button', { name: 'Change role' }).props.accessibilityState.disabled).toBe(true);
  fireEvent.press(screen.getByRole('radio', { name: 'Course manager' }));
  fireEvent.changeText(screen.getByLabelText('Reason (optional)'), ' Friday group ');
  fireEvent.press(screen.getByText('Change role'));
  expect(alert.mock.calls[0][0]).toBe('Make Abel Bekele a course manager?');
  expect(changeRole).not.toHaveBeenCalled();

  jest.mocked(changeRole).mockResolvedValue(account({
    role: 'course_manager',
    changes: [{ id: 'c1', from_role: 'student', to_role: 'course_manager', from_status: 'active', to_status: 'active', reason: 'Friday group', changed_by_name: 'Sara', created_at: '2027-01-02T09:00:00Z' }],
  }));
  await answer('Change role');
  expect(changeRole).toHaveBeenCalledWith('s1', 'course_manager', 'Friday group', 'tok');
  expect(await screen.findByText('Student → Course manager')).toBeTruthy();
  expect(screen.getByText(/^Sara • /)).toBeTruthy();
  expect(screen.getByLabelText('Reason (optional)').props.value).toBe('');
});

it('warns before making someone an admin', async () => {
  await open();
  fireEvent.press(screen.getByRole('radio', { name: 'Admin' }));
  fireEvent.press(screen.getByText('Change role'));
  expect(alert.mock.calls[0].slice(0, 2)).toEqual(['Make Abel Bekele an admin?', expect.stringContaining('change everything')]);
});

it('disables an account, and offers only to enable a disabled one', async () => {
  await open();
  jest.mocked(setAccountEnabled).mockResolvedValue(account({ account_status: 'disabled' }));
  fireEvent.press(screen.getByText('Disable account'));
  await answer('Disable');
  expect(setAccountEnabled).toHaveBeenCalledWith('s1', false, '', 'tok');

  expect(await screen.findByText('Enable account')).toBeTruthy();
  expect(screen.queryByText('Disable account')).toBeNull();
  expect(screen.queryByText('Change role')).toBeNull();
  expect(screen.getByRole('radio', { name: 'Admin' }).props.accessibilityState.disabled).toBe(true);
});

it("has nothing to press on the admin's own account", async () => {
  await open({ is_self: true, role: 'admin' });
  expect(screen.getByText(/your own account/)).toBeTruthy();
  for (const label of ['Change role', 'Disable account', 'Enable account']) expect(screen.queryByText(label)).toBeNull();
});

it('sends a waiting person to approvals, and lets a refused one be approved', async () => {
  await open({ account_status: 'pending' });
  fireEvent.press(screen.getByText('Open Pending User Approvals'));
  expect(mockPush).toHaveBeenCalledWith('/pending-users');
  expect(screen.queryByText('Disable account')).toBeNull();
  screen.unmount();

  await open({ account_status: 'rejected' });
  fireEvent.press(screen.getByText('Approve account'));
  jest.mocked(getAccount).mockResolvedValue(account());
  await answer('Approve');
  expect(approveUser).toHaveBeenCalledWith('u1', 'tok');
  expect(await screen.findByText('Disable account')).toBeTruthy();
});

it('says why a change was refused and loads the account again', async () => {
  await open();
  jest.mocked(setAccountEnabled).mockRejectedValue(new Error('You do not have permission to perform this action.'));
  fireEvent.press(screen.getByText('Disable account'));
  await answer('Disable');
  await waitFor(() => expect(alert).toHaveBeenLastCalledWith('Not saved', 'You do not have permission to perform this action.'));
  expect(getAccount).toHaveBeenCalledTimes(2);
  expect(mockToast).not.toHaveBeenCalled();
});
