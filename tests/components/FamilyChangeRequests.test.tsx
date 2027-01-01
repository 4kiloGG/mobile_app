import React from 'react';
import { Alert } from 'react-native';
import { act, render, fireEvent, waitFor } from '@testing-library/react-native';
import FamilyChangeRequestScreen from '@/app/(main)/hub/family-change-request';
import AdminFamilyChangeRequestsScreen from '@/app/(main)/(admin)/family-change-requests';
import {
  cancelFamilyChangeRequest,
  createFamilyChangeRequest,
  decideFamilyChangeRequest,
  listAdminFamilyChangeRequests,
  listMyFamilyChangeRequests,
} from '@/services/family-change-requests';
import { listFamilies } from '@/services/families';
import { queryWrapper } from '../helpers/query';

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
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok' }),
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
    },
    spacing: { 4: 16 },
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
    <TouchableOpacity onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});
jest.mock('@/services/family-change-requests', () => ({
  createFamilyChangeRequest: jest.fn(),
  listMyFamilyChangeRequests: jest.fn(),
  cancelFamilyChangeRequest: jest.fn(),
  listAdminFamilyChangeRequests: jest.fn(),
  decideFamilyChangeRequest: jest.fn(),
}));
jest.mock('@/services/families', () => ({
  listFamilies: jest.fn(),
}));

describe('Q33 Family Change Request screens', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('student submits a reason and can cancel a pending request', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listMyFamilyChangeRequests as jest.Mock)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: 'fcr-1',
          student_id: 's-1',
          current_family_code: 'F01',
          reason: 'Schedule conflict',
          status: 'pending',
        },
      ])
      .mockResolvedValueOnce([]);
    (createFamilyChangeRequest as jest.Mock).mockResolvedValueOnce({
      id: 'fcr-1',
      student_id: 's-1',
      reason: 'Schedule conflict',
      status: 'pending',
    });
    (cancelFamilyChangeRequest as jest.Mock).mockResolvedValueOnce({
      id: 'fcr-1',
      student_id: 's-1',
      reason: 'Schedule conflict',
      status: 'cancelled',
    });

    const { getByPlaceholderText, getByText, findByText } = render(<FamilyChangeRequestScreen />);
    fireEvent.changeText(getByPlaceholderText('Share your reason'), 'Schedule conflict');
    fireEvent.press(getByText('Submit Request'));

    await waitFor(() => {
      expect(createFamilyChangeRequest).toHaveBeenCalledWith('tok', 'Schedule conflict');
    });
    fireEvent.press(await findByText('Cancel Request'));
    await waitFor(() => {
      expect(cancelFamilyChangeRequest).toHaveBeenCalledWith('tok', 'fcr-1');
    });
    alertSpy.mockRestore();
  });

  it('shows leadership warnings and waits for confirmation before approving a family change', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listAdminFamilyChangeRequests as jest.Mock).mockResolvedValue([
      {
        id: 'fcr-1',
        student_id: 's-1',
        student_name: 'Abel One',
        member_id: 'GG-2016-0001',
        current_family_id: 'fam-a',
        current_family_code: 'F01',
        reason: 'Schedule conflict',
        status: 'pending',
        warnings: ['family_left_without_father'],
      },
    ]);
    (listFamilies as jest.Mock).mockResolvedValue({
      items: [
        { id: 'fam-a', code: 'F01', name: 'Family A', active: true },
        { id: 'fam-b', code: 'F02', name: 'Family B', active: true },
      ],
    });
    (decideFamilyChangeRequest as jest.Mock).mockResolvedValueOnce({
      id: 'fcr-1',
      student_id: 's-1',
      assigned_family_id: 'fam-b',
      reason: 'Schedule conflict',
      status: 'approved',
    });

    const { findByText, getByText } = render(<AdminFamilyChangeRequestsScreen />, queryWrapper());
    expect(await findByText('Abel One')).toBeTruthy();
    fireEvent.press(getByText('F02 · Family B'));
    fireEvent.press(getByText('Approve & Assign'));

    expect(decideFamilyChangeRequest).not.toHaveBeenCalled();
    const confirmation = alertSpy.mock.calls.find(([title]) => title === 'Confirm family change');
    expect(confirmation?.[1]).toContain('The family will have no father.');
    const confirmButton = confirmation?.[2]?.find(button => button.text === 'Approve & Assign');
    expect(confirmButton).toBeTruthy();
    await act(async () => {
      confirmButton?.onPress?.();
    });

    await waitFor(() => {
      expect(decideFamilyChangeRequest).toHaveBeenCalledWith('tok', 'fcr-1', {
        decision: 'approve',
        assigned_family_id: 'fam-b',
        note: undefined,
      });
    });
    alertSpy.mockRestore();
  });
});
