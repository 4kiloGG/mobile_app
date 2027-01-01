import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AdminRepeatRequestsScreen from '@/app/(main)/(admin)/repeat-requests';
import { decideRepeatRequest, listAdminRepeatRequests } from '@/services/repeat-requests';

jest.mock('@/services/repeat-requests', () => ({
  listAdminRepeatRequests: jest.fn(),
  decideRepeatRequest: jest.fn(),
}));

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
  useAuth: () => ({ token: 'admin-tok' }),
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
jest.mock('@/components/primitives/Button', () => ({ title, onPress }: any) => {
  const { TouchableOpacity, Text } = require('react-native');
  return (
    <TouchableOpacity onPress={onPress}>
      <Text>{title}</Text>
    </TouchableOpacity>
  );
});

const mockedList = listAdminRepeatRequests as jest.Mock;
const mockedDecide = decideRepeatRequest as jest.Mock;

describe('AdminRepeatRequestsScreen', () => {
  beforeEach(() => {
    mockedList.mockReset();
    mockedDecide.mockReset();
  });

  it('approves a pending repeat request with optional note', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    mockedList.mockResolvedValue([
      {
        id: 'rr-1',
        student_id: 'stu-1',
        student_name: 'Abebe Kebede',
        from_batch_year: 2016,
        to_batch_year: 2017,
        reason: 'Missed semester',
        status: 'pending',
        created_at: '2026-12-23T09:00:00Z',
      },
    ]);
    mockedDecide.mockResolvedValueOnce({
      request: {
        id: 'rr-1',
        student_id: 'stu-1',
        from_batch_year: 2016,
        to_batch_year: 2017,
        status: 'approved',
        created_at: '2026-12-23T09:00:00Z',
      },
      batch_year: 2017,
      year_of_study: 3,
    });

    const { getByText, getByPlaceholderText } = render(<AdminRepeatRequestsScreen />);

    await waitFor(() => {
      expect(getByText('Abebe Kebede')).toBeTruthy();
      expect(getByText('Batch 2016 → Batch 2017')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('Optional decision note'), 'Approved by lead');
    fireEvent.press(getByText('Approve'));

    await waitFor(() => {
      expect(mockedDecide).toHaveBeenCalledWith('admin-tok', 'rr-1', {
        decision: 'approve',
        note: 'Approved by lead',
      });
    });

    alertSpy.mockRestore();
  });
});
