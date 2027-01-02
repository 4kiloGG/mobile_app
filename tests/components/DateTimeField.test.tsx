import React from 'react';
import { Platform } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import DateTimeField from '@/components/forms/DateTimeField';

let mockPicker: any;
jest.mock('@react-native-community/datetimepicker', () => (props: any) => { mockPicker = props; return null; });
jest.mock('@/hooks/useColor', () => ({ useColor: () => ({ color: '#333333' }) }));
jest.mock('@/contexts/ThemeContext', () => ({ useThemeTokens: () => ({ colors: {} }) }));

const platform = Platform.OS;
beforeEach(() => { mockPicker = undefined; Platform.OS = 'android'; });
afterAll(() => { Platform.OS = platform; });

test('cancelling the picker leaves an empty field empty', () => {
  const onChange = jest.fn();
  render(<DateTimeField label="QR Opens" value="" onChange={onChange} />);
  fireEvent.press(screen.getByLabelText('QR Opens: not set'));
  act(() => mockPicker.onChange({ type: 'dismissed' }));
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByText('Tap to choose')).toBeTruthy();
});

test('choosing a date, then a time, saves both and shows them readably', () => {
  const onChange = jest.fn();
  const view = render(<DateTimeField label="Starts" value="" onChange={onChange} />);
  fireEvent.press(screen.getByLabelText('Starts: not set'));
  act(() => mockPicker.onChange({ type: 'set' }, new Date(2027, 0, 2, 9, 0)));
  expect(mockPicker.mode).toBe('time');
  view.rerender(<DateTimeField label="Starts" value={onChange.mock.lastCall[0]} onChange={onChange} />);
  act(() => mockPicker.onChange({ type: 'set' }, new Date(2027, 0, 2, 16, 30)));
  expect(onChange).toHaveBeenLastCalledWith('2027-01-02T16:30');
  expect(screen.queryByText(/T16:30/)).toBeNull();
  expect(screen.getByText(/2027/)).toBeTruthy();
});
