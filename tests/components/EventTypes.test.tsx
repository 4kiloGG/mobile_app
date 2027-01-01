import React from 'react';
import { Alert } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import AdminEventTypesScreen from '@/app/(main)/(admin)/event-types';
import EventEditor from '@/components/composite/EventEditor';
import { listEventTypes } from '@/services/events/events';
import { createEventType, updateEventType } from '@/services/events/eventsAdmin';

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
      danger: '#b91c1c',
    },
    spacing: { 4: 16 },
  }),
}));
jest.mock('@/hooks/useColor', () => ({
  useColor: () => ({ color: '#111' }),
}));
jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: jest.fn() }),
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
jest.mock('@/components/forms/MediaImagePicker', () => () => null);
jest.mock('@/components/forms/MarkdownToolbar', () => () => null);
jest.mock('@/components/primitives/MarkdownRenderer', () => () => null);
jest.mock('@/components/forms/DateTimeField', () => ({ label, value, onChange }: any) => {
  const { TextInput } = require('react-native');
  return <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} />;
});
jest.mock('@/services/events/events', () => ({
  listEventTypes: jest.fn(),
}));
jest.mock('@/services/events/eventsAdmin', () => ({
  createEventType: jest.fn(),
  updateEventType: jest.fn(),
}));

describe('Q35 Event Types UI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('AdminEventTypesScreen lists types, creates a new type, and toggles active status', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    (listEventTypes as jest.Mock).mockResolvedValue([
      { id: 'et-1', slug: 'fellowship', name: 'Fellowship', active: true, sort_order: 1 },
    ]);
    (createEventType as jest.Mock).mockResolvedValueOnce({
      id: 'et-2', slug: 'prayer', name: 'Prayer', active: true, sort_order: 2,
    });
    (updateEventType as jest.Mock).mockResolvedValueOnce({
      id: 'et-1', slug: 'fellowship', name: 'Fellowship', active: false, sort_order: 1,
    });

    const { findByText, getByPlaceholderText, getByText } = render(<AdminEventTypesScreen />);
    expect(await findByText('Fellowship')).toBeTruthy();

    fireEvent.changeText(getByPlaceholderText('Type name (e.g. Prayer Night)'), 'Prayer');
    fireEvent.press(getByText('Add Type'));
    await waitFor(() => {
      expect(createEventType).toHaveBeenCalledWith(
        { name: 'Prayer', description: null, sort_order: 2 },
        'admin-tok'
      );
    });

    fireEvent.press(getByText('Deactivate'));
    await waitFor(() => {
      expect(updateEventType).toHaveBeenCalledWith('et-1', { active: false }, 'admin-tok');
    });
    alertSpy.mockRestore();
  });

  it('EventEditor passes selected event_type_id on submit', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByPlaceholderText, getByText, getByLabelText } = render(
      <EventEditor
        eventTypes={[
          { id: 'et-1', slug: 'fellowship', name: 'Fellowship', active: true, sort_order: 1 },
          { id: 'et-2', slug: 'retreat', name: 'Retreat', active: true, sort_order: 2 },
        ]}
        onSubmit={onSubmit}
      />
    );

    fireEvent.changeText(getByPlaceholderText('Title'), 'Annual Retreat');
    fireEvent.press(getByText('Retreat'));
    fireEvent.changeText(getByLabelText('Starts'), '2026-12-25T10:00:00Z');
    fireEvent.changeText(getByLabelText('Ends'), '2026-12-25T14:00:00Z');
    fireEvent.press(getByText('Save'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Annual Retreat',
          event_type_id: 'et-2',
        })
      );
    });
  });
});
