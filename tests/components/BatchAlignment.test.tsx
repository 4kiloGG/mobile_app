import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { UserApprovalCard } from '@/components/composite/UserApprovalCard';
import { approveUser } from '@/services/admin';

jest.mock('@/services/admin', () => ({
  approveUser: jest.fn().mockResolvedValue({ message: 'ok' }),
  rejectUser: jest.fn().mockResolvedValue({ message: 'ok' }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ user: { token: 'admin-tok' } }),
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({ colors: {}, radii: {}, shadows: {}, spacing: {} }),
}));

jest.mock('@/components/primitives/Card', () => ({
  Card: ({ children }: any) => children,
}));
jest.mock('@/components/primitives/Typography', () => ({
  Typography: ({ children }: any) => {
    const { Text } = require('react-native');
    return <Text>{children}</Text>;
  },
}));
jest.mock('@/components/primitives/Button', () => ({
  Button: ({ title, onPress }: any) => {
    const { TouchableOpacity, Text } = require('react-native');
    return (
      <TouchableOpacity onPress={onPress}>
        <Text>{title}</Text>
      </TouchableOpacity>
    );
  },
}));
jest.mock('@/components/primitives/Select', () => {
  const React = require('react');
  const { TouchableOpacity, Text } = require('react-native');
  return function MockSelect({ value, onChange }: any) {
    return (
      <TouchableOpacity testID="batch-select" onPress={() => onChange('2018')}>
        <Text>{value || 'Select batch'}</Text>
      </TouchableOpacity>
    );
  };
});

describe('UserApprovalCard batch confirmation', () => {
  it('displays formatted batch/year and sends confirmed batch_year on approve', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      const approveBtn = buttons?.find(b => b.text === 'Approve');
      approveBtn?.onPress?.();
    });
    const onApproved = jest.fn();

    const { getByText, getByTestId } = render(
      <UserApprovalCard
        user={{
          id: 's-1',
          user_id: 'u-1',
          first_name: 'Abebe',
          last_name: 'Kebede',
          email: 'abebe@example.com',
          phone: '+251911000000',
          department: 'CS',
          academic_year: null,
          batch_year: 2017,
          joined_on: null,
          year_of_study: 3,
          created_at: '2026-12-23T09:00:00Z',
        }}
        onUserApproved={onApproved}
        onUserRejected={jest.fn()}
      />
    );

    expect(getByText('Batch 2017 · Year 3')).toBeTruthy();

    fireEvent.press(getByTestId('batch-select'));
    fireEvent.press(getByText('Approve'));

    await waitFor(() => {
      expect(approveUser).toHaveBeenCalledWith('u-1', 'admin-tok', { batch_year: 2018 });
      expect(onApproved).toHaveBeenCalledWith('u-1');
    });

    alertSpy.mockRestore();
  });
});
