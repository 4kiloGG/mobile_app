import React from 'react';
import { render } from '@testing-library/react-native';
import TagChip from '../../components/primitives/TagChip';
import { ThemeProvider } from '../../contexts/ThemeContext';

describe('TagChip', () => {
  it('renders label', () => {
    const { getByText } = render(<ThemeProvider><TagChip label="news" /></ThemeProvider>);
    expect(getByText('news')).toBeTruthy();
  });
});
