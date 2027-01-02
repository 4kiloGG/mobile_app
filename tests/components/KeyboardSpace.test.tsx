import React from 'react';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import { render } from '@testing-library/react-native';
import { KeyboardSpace } from '@/components/navigation/KeyboardSpace';

let mockOpen = false;
jest.mock('@/hooks/useKeyboardOpen', () => ({ useKeyboardOpen: () => mockOpen }));
jest.mock('@/contexts/ThemeContext', () => ({ useThemeTokens: () => ({ colors: { bg: '#000' } }) }));

const original = Platform.OS;
afterEach(() => { Platform.OS = original; });

it.each([
  ['android', true, true],
  ['android', false, false], // or a strip stays at the bottom after the keyboard closes
  ['ios', true, false], // or forms would move twice
] as const)('on %s with the keyboard open=%s it makes room: %s', (os, open, expected) => {
  Platform.OS = os;
  mockOpen = open;
  const view = render(<KeyboardSpace><Text>screen</Text></KeyboardSpace>);
  expect(view.UNSAFE_getByType(KeyboardAvoidingView).props.enabled).toBe(expected);
  expect(view.getByText('screen')).toBeTruthy();
});
