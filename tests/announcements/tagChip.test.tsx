import React from 'react';
import { render } from '@testing-library/react-native';
import TagChip from '../../components/primitives/TagChip';

describe('TagChip', () => {
  it('renders label', () => {
    const { getByText } = render(<TagChip label="news" />);
    expect(getByText('news')).toBeTruthy();
  });
});
