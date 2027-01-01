import React from 'react';
import { Alert } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import AddAdminStudentScreen from '@/app/(main)/(admin)/students/add';
import AdminBroadcastScreen from '@/app/(main)/(admin)/broadcast';
import AdminLeaveRequests from '@/app/(main)/(admin)/leave-requests/index';
import { createAdminStudent } from '@/services/admin';
import {
  getBroadcastHistory,
  getBroadcastStats,
  getPushAdminStats,
  previewBroadcastTargets,
  sendBroadcast,
} from '@/services/broadcast';
import { adminDecideLeaveRequest, listLeaveRequests } from '@/services/families';
import { adminKeys } from '@/services/cache/keys-admin';

const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ back: mockBack, replace: jest.fn(), push: jest.fn() }),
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

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'admin-tok', isAdmin: true }),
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
      statusError: '#b91c1c',
      primary: '#0a5d47',
      primaryContrast: '#fff',
    },
    spacing: { 2: 8, 3: 12, 4: 16, 5: 20, 8: 32 },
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
    <TouchableOpacity disabled={disabled} onPress={onPress}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});
jest.mock('@/components/primitives/TextField', () => ({ label, value, onChangeText, error }: any) => {
  const { View, TextInput, Text } = require('react-native');
  return (
    <View>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChangeText} />
      {error ? <Text>{error}</Text> : null}
    </View>
  );
});
jest.mock('@/components/primitives/Select', () => ({ placeholder, options, onChange, value, error }: any) => {
  const { View, TouchableOpacity, Text } = require('react-native');
  return (
    <View>
      <Text>{value || placeholder}</Text>
      {options?.[0] ? (
        <TouchableOpacity accessibilityLabel={`Select ${placeholder}`} onPress={() => onChange(options[0].value)}>
          <Text>{options[0].label}</Text>
        </TouchableOpacity>
      ) : null}
      {error ? <Text>{error}</Text> : null}
    </View>
  );
});
jest.mock('@/components/primitives/TagChip', () => ({ label }: any) => {
  const { Text } = require('react-native');
  return <Text>{label}</Text>;
});

jest.mock('@/services/admin', () => ({
  createAdminStudent: jest.fn(),
}));
jest.mock('@/services/broadcast', () => ({
  getBroadcastHistory: jest.fn(),
  getBroadcastStats: jest.fn(),
  getPushAdminStats: jest.fn(),
  previewBroadcastTargets: jest.fn(),
  sendBroadcast: jest.fn(),
}));
jest.mock('@/services/families', () => ({
  listLeaveRequests: jest.fn(),
  adminDecideLeaveRequest: jest.fn(),
}));

function wrap(node: React.ReactElement, qc?: QueryClient) {
  const client = qc ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{node}</QueryClientProvider>);
}

describe('AddAdminStudentScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('shows inline validation errors on empty submit', async () => {
    const { getByText } = wrap(<AddAdminStudentScreen />);
    fireEvent.press(getByText('Create student'));
    await waitFor(() => {
      expect(getByText('Please fix the highlighted fields.')).toBeTruthy();
      expect(createAdminStudent).not.toHaveBeenCalled();
    });
  });

  it('creates student, invalidates admin stats, and goes back', async () => {
    (createAdminStudent as jest.Mock).mockResolvedValueOnce({ id: 'u-1', student_id: 's-1', status: 'active' });
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const spy = jest.spyOn(qc, 'invalidateQueries');
    const { getByLabelText, getByText } = wrap(<AddAdminStudentScreen />, qc);

    fireEvent.changeText(getByLabelText('First name'), 'Abebe');
    fireEvent.changeText(getByLabelText('Last name'), 'Kebede');
    fireEvent.changeText(getByLabelText('Email'), 'abebe@gmail.com');
    fireEvent.changeText(getByLabelText('Initial password'), 'Password#1');
    fireEvent.press(getByText('Create student'));

    await waitFor(() => expect(createAdminStudent).toHaveBeenCalled());
    expect(spy).toHaveBeenCalledWith({ queryKey: adminKeys.stats() });
    expect(mockBack).toHaveBeenCalled();
  });

  it('maps FastAPI 422 validation errors onto matching fields', async () => {
    (createAdminStudent as jest.Mock).mockRejectedValueOnce({
      code: '422',
      message: 'Validation failed',
      status: 422,
      meta: { validationErrors: [{ loc: ['body', 'email'], msg: 'Invalid email address' }] },
    });
    const { getByLabelText, getByText } = wrap(<AddAdminStudentScreen />);

    fireEvent.changeText(getByLabelText('First name'), 'Abebe');
    fireEvent.changeText(getByLabelText('Last name'), 'Kebede');
    fireEvent.changeText(getByLabelText('Email'), 'abebe@gmail.com');
    fireEvent.changeText(getByLabelText('Initial password'), 'Password#1');
    fireEvent.press(getByText('Create student'));

    await waitFor(() => expect(getByText('Invalid email address')).toBeTruthy());
  });
});

describe('AdminBroadcastScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getBroadcastHistory as jest.Mock).mockResolvedValue([]);
    (getBroadcastStats as jest.Mock).mockResolvedValue({ total_broadcasts: 0, total_recipients: 0 });
    (getPushAdminStats as jest.Mock).mockResolvedValue({
      total_devices: 10,
      active_devices: 8,
      platform_breakdown: { android: { total: 6, active: 5 }, ios: { total: 4, active: 3 } },
    });
    (previewBroadcastTargets as jest.Mock).mockResolvedValue({ target_count: 5 });
  });

  it('shows ApiErrorShape messages and blocks double send', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    let resolveSend: (v: any) => void = () => {};
    (sendBroadcast as jest.Mock).mockImplementationOnce(
      () => new Promise(resolve => { resolveSend = resolve; })
    );

    const { getByLabelText, getByText } = wrap(<AdminBroadcastScreen />);
    await waitFor(() => expect(getBroadcastHistory).toHaveBeenCalled());

    fireEvent.changeText(getByLabelText('Broadcast title'), 'Hello');
    fireEvent.changeText(getByLabelText('Broadcast message'), 'Test body');
    fireEvent.press(getByText('Review and Send'));
    expect(alertSpy).toHaveBeenCalledTimes(1);

    // Second tap while confirm dialog is open is ignored
    fireEvent.press(getByText('Review and Send'));
    expect(alertSpy).toHaveBeenCalledTimes(1);

    const buttons = alertSpy.mock.calls[0][2] as any[];
    buttons[1].onPress();
    await waitFor(() => expect(sendBroadcast).toHaveBeenCalledTimes(1));

    resolveSend({ message: 'Queued', target_count: 5, status: 'sent' });
    await waitFor(() => expect(alertSpy).toHaveBeenCalledTimes(2));
    alertSpy.mockRestore();
  });

  it('surfaces plain ApiErrorShape message when preview fails', async () => {
    (previewBroadcastTargets as jest.Mock).mockRejectedValueOnce({
      code: '500',
      message: 'No target users found',
      status: 500,
    });
    const { getByText } = wrap(<AdminBroadcastScreen />);
    await waitFor(() => expect(getBroadcastHistory).toHaveBeenCalled());

    fireEvent.press(getByText('Preview recipients'));
    await waitFor(() => expect(getByText('No target users found')).toBeTruthy());
  });
});

describe('AdminLeaveRequests warnings', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('requires confirmation with warnings and displays approval reply warnings', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listLeaveRequests as jest.Mock).mockResolvedValue({
      items: [
        {
          id: 'leave-12345678',
          family_id: 'fam-1',
          member_id: 'mem-1',
          student_id: 'stu-1',
          student_name: 'Abel Tadesse',
          student_member_id: 'GG-2017-0015',
          family_name: 'F01',
          father_answered_at: '2026-12-21T10:00:00+00:00',
          requested_by: 'u-1',
          requested_at: '2026-12-20T10:00:00+00:00',
          description: 'Moving out',
          father_approved: false,
          mother_approved: true,
          admin_approved: false,
          resolved_at: null,
          cancelled_at: null,
          warnings: ['family_left_without_father'],
        },
      ],
    });
    (adminDecideLeaveRequest as jest.Mock).mockResolvedValueOnce({
      request: {
        id: 'leave-12345678',
        family_id: 'fam-1',
        member_id: 'mem-1',
        student_id: 'stu-1',
        requested_by: 'u-1',
        requested_at: '2026-12-20T10:00:00+00:00',
        father_approved: false,
        mother_approved: true,
        admin_approved: true,
        resolved_at: '2026-12-24T10:00:00+00:00',
        cancelled_at: null,
        warnings: ['family_left_without_father'],
      },
    });

    const { getByText } = wrap(<AdminLeaveRequests />);
    await waitFor(() => expect(getByText('Approve')).toBeTruthy());
    expect(getByText('Abel Tadesse')).toBeTruthy();
    expect(getByText(/GG-2017-0015 · Leaving F01/)).toBeTruthy();
    expect(getByText(/The family will have no father/)).toBeTruthy();
    expect(getByText('Father declined')).toBeTruthy();
    expect(getByText('Mother approved')).toBeTruthy();

    fireEvent.press(getByText('Approve'));
    expect(adminDecideLeaveRequest).not.toHaveBeenCalled();
    const confirmButtons = alertSpy.mock.calls[0][2] as any[];
    confirmButtons[1].onPress();

    await waitFor(() => expect(adminDecideLeaveRequest).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(alertSpy).toHaveBeenCalledWith('Decision saved with warnings', expect.stringContaining('The family will have no father'))
    );
    alertSpy.mockRestore();
  });

  it('rejects only after asking, and sends no answer on behalf of the leaders', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (adminDecideLeaveRequest as jest.Mock).mockResolvedValueOnce({ request: { warnings: [] } });
    const { getByText, queryByText } = wrap(<AdminLeaveRequests />);
    await waitFor(() => expect(getByText('Reject')).toBeTruthy());
    expect(queryByText('Require leaders')).toBeNull();

    fireEvent.press(getByText('Reject'));
    expect(adminDecideLeaveRequest).not.toHaveBeenCalled();
    (alertSpy.mock.calls[0][2] as any[])[1].onPress();

    await waitFor(() =>
      expect(adminDecideLeaveRequest).toHaveBeenCalledWith(expect.anything(), 'leave-12345678', { admin_approved: false })
    );
    alertSpy.mockRestore();
  });
});
