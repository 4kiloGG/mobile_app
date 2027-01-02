import React from 'react';
import { Animated, StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { AuthHero } from '@/components/composite/auth/AuthHero';
import { lightColors, darkColors } from '@/theme/colors';

let mockColors: unknown;
jest.mock('@/contexts/ThemeContext', () => ({ useThemeTokens: () => ({ colors: mockColors }) }));

describe('AuthHero', () => {
  it.each([['light', lightColors], ['dark', darkColors]])('keeps its text light on the green background in %s mode', (_mode, colors) => {
    mockColors = colors;
    const value = new Animated.Value(1);
    const { getByText } = render(
      <AuthHero title="Join Us Today" subtitle="Start here" illustration={1} heroAnim={value} logoScale={value} logoRotate={value} />
    );
    expect(StyleSheet.flatten(getByText('Join Us Today').props.style).color).toBe('#F4F7FA');
    expect(StyleSheet.flatten(getByText('Start here').props.style).color).toBe('#F4F7FACC');
  });
});
