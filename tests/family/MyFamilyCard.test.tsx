import React from 'react';
import { render } from '@testing-library/react-native';
import MyFamilyCard from '@/components/composite/family/MyFamilyCard';
import { ThemeProvider } from '@/contexts/ThemeContext';

const mockFamily = {
  id: 1,
  code: 'A1',
  name: null,
  members: [
    { id: 10, user_id: 'u1', profile_id: null, academic_year: null, department: null, is_leader: true },
    { id: 11, user_id: 'u2', profile_id: null, academic_year: null, department: null, is_leader: false },
  ],
  apostles: [ { id: 20, user_id: 'a1', profile_id: null } ]
};

describe('MyFamilyCard', () => {
  it('renders placeholder when no family', () => {
    const { getByText } = render(<ThemeProvider><MyFamilyCard family={null} /></ThemeProvider>);
    expect(getByText(/not assigned/i)).toBeTruthy();
  });
  it('renders family code and members', () => {
    const { getByText } = render(<ThemeProvider><MyFamilyCard family={mockFamily as any} /></ThemeProvider>);
    expect(getByText(/Code: A1/)).toBeTruthy();
    expect(getByText(/u1/)).toBeTruthy();
    expect(getByText(/u2/)).toBeTruthy();
    expect(getByText(/a1/)).toBeTruthy();
  });
});
