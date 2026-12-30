import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import EditEventScreen from '@/app/(main)/events/edit/[id]';
import { getEvent } from '@/services/events/events';
import { deleteEvent } from '@/services/events/eventsAdmin';
import { queryWrapper } from '../helpers/query';

const mockReplace = jest.fn();
const mockBack = jest.fn();
const mockShow = jest.fn();

jest.mock('expo-router', () => ({
  useLocalSearchParams: () => ({ id: 'e1' }),
  useRouter: () => ({ replace: mockReplace, back: mockBack }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', isAuthenticated: true, isAdmin: true, status: 'authenticated' }),
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    mode: 'light',
    colors: new Proxy({}, { get: () => '#111111' }),
  }),
}));

jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: mockShow }) }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return { SafeAreaView: View };
});

jest.mock('@/components/primitives/ProfessionalHeader', () => {
  const { View } = require('react-native');
  return {
    ProfessionalHeader: ({ title, rightActions }: any) => (
      <View>
        {rightActions}
      </View>
    ),
  };
});

jest.mock('@/components/composite/EventEditor', () => () => null);
jest.mock('@/services/events/events');
jest.mock('@/services/events/eventsAdmin');

describe('event edit screen delete', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      const remove = buttons?.find(button => button.text === 'Delete');
      remove?.onPress?.();
    });
    jest.mocked(getEvent).mockResolvedValue({
      id: 'e1',
      title: 'Retreat',
      starts_at: '2026-12-30T09:00:00Z',
      ends_at: '2026-12-30T12:00:00Z',
      created_at: '2026-12-20T09:00:00Z',
    });
    jest.mocked(deleteEvent).mockResolvedValue(undefined);
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  it('asks, deletes the event and returns to the refreshed events list', async () => {
    const view = render(<EditEventScreen />, queryWrapper());

    const deleteButton = await view.findByLabelText('Delete event');
    await act(async () => {
      fireEvent.press(deleteButton);
    });

    await waitFor(() => {
      expect(deleteEvent).toHaveBeenCalledWith('e1', 'tok');
      expect(mockReplace).toHaveBeenCalledWith({ pathname: '/(main)/events' });
      expect(mockShow).toHaveBeenCalledWith('Event deleted', 'success');
    });
  });
});
