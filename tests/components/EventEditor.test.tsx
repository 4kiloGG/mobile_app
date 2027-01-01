import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import EventEditor from '@/components/composite/EventEditor';

const mockShow = jest.fn();

jest.mock('@/components/primitives/Toast', () => ({
  useToast: () => ({ show: mockShow }),
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: {
      primary: '#0a5d47',
      primaryContrast: '#fff',
      danger: '#dc2626',
    },
  }),
}));

jest.mock('@/hooks/useColor', () => ({
  useColor: () => ({ color: '#333' }),
}));

jest.mock('@/components/forms/MediaImagePicker', () => () => null);
jest.mock('@/components/forms/MarkdownToolbar', () => () => null);
jest.mock('@/components/primitives/MarkdownRenderer', () => () => null);
jest.mock('@/components/forms/DateTimeField', () => {
  const React = require('react');
  const { TextInput } = require('react-native');
  return function MockDateTimeField({ label, value, onChange, error }: any) {
    return (
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChange}
        placeholder={error || label}
      />
    );
  };
});

describe('EventEditor', () => {
  beforeEach(() => {
    mockShow.mockClear();
  });

  it('rejects missing ends_at', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = render(
      <EventEditor
        initial={{
          title: 'Prayer Night',
          starts_at: '2026-12-25T18:00:00Z',
          ends_at: '',
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).not.toHaveBeenCalled();
      expect(getByText('End time required')).toBeTruthy();
    });
  });

  it('rejects qr_closes_at after ends_at', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = render(
      <EventEditor
        initial={{
          title: 'Prayer Night',
          starts_at: '2026-12-25T18:00:00Z',
          ends_at: '2026-12-25T20:00:00Z',
          qr_closes_at: '2026-12-25T21:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).not.toHaveBeenCalled();
      expect(mockShow).toHaveBeenCalledWith('QR close time must be on or before event end', 'error');
    });
  });

  it('submits valid event times including QR window', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = render(
      <EventEditor
        initial={{
          title: 'Prayer Night',
          description: 'Join us',
          starts_at: '2026-12-25T18:00:00Z',
          ends_at: '2026-12-25T20:00:00Z',
          qr_opens_at: '2026-12-25T17:00:00Z',
          qr_closes_at: '2026-12-25T19:30:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Prayer Night',
          starts_at: '2026-12-25T18:00:00.000Z',
          ends_at: '2026-12-25T20:00:00.000Z',
          qr_opens_at: '2026-12-25T17:00:00.000Z',
          qr_closes_at: '2026-12-25T19:30:00.000Z',
          reminder_offsets_minutes: [1440],
        })
      );
    });
  });

  it('sends picked local times as UTC, so a mixed form keeps one consistent window', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const view = render(
      <EventEditor
        initial={{ title: 'Prayer Night', starts_at: '2026-12-25T15:00:00Z', ends_at: '2026-12-25T17:00:00Z' }}
        onSubmit={onSubmit}
      />
    );
    // Jest runs in Addis Ababa time (see tests/global-setup.js), three hours ahead of UTC.
    expect(new Date('2026-12-25T19:00').toISOString()).toBe('2026-12-25T16:00:00.000Z');
    fireEvent.changeText(view.getByLabelText('Starts'), '2026-12-25T19:00');

    fireEvent.press(view.getByText('Save'));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ starts_at: '2026-12-25T16:00:00.000Z', ends_at: '2026-12-25T17:00:00.000Z' })
      )
    );
  });

  it('allows toggling multiple reminder presets', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = render(
      <EventEditor
        initial={{
          title: 'Conference',
          starts_at: '2026-12-25T18:00:00Z',
          ends_at: '2026-12-25T20:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.press(getByText('1 hour before'));
    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          reminder_offsets_minutes: [1440, 60],
        })
      );
    });
  });

  it('allows disabling reminders completely', async () => {
    const onSubmit = jest.fn().mockResolvedValue(undefined);
    const { getByText } = render(
      <EventEditor
        initial={{
          title: 'Quiet Gathering',
          starts_at: '2026-12-25T18:00:00Z',
          ends_at: '2026-12-25T20:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    fireEvent.press(getByText('No reminders'));
    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          reminder_offsets_minutes: [],
        })
      );
    });
  });
});
