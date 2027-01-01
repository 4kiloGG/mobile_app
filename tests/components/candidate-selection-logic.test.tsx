import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import CandidateSelectionList from '../../components/composite/family/CandidateSelectionList';
import { RoleCategory } from '../../components/composite/family/CandidateSelectionList';
import { ThemeProvider } from '../../contexts/ThemeContext';

// Wrap renders in ThemeProvider because primitives (Card, Typography) call
// useThemeTokens which requires the context to be present.
function Wrapper({ children }: { children: React.ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

const students = [
  { id: '1', full_name: 'Alice', department: 'ENG', academic_year: '2025' },
  { id: '2', full_name: 'Bob', department: 'SCI', academic_year: '2025' },
] as any;

describe('CandidateSelectionList exclusivity', () => {
  it('toggles selection and reflects state', () => {
    const selected = {
      mother: new Set<string>(),
      father: new Set<string>(),
      apostle: new Set<string>(),
    };

    const onToggle = jest.fn((id: string, role: RoleCategory) => {
      // mimic exclusivity (remove from all other roles then add to chosen)
      (['mother', 'father', 'apostle'] as RoleCategory[]).forEach(r => selected[r].delete(id));
      selected[role].add(id);
    });

    const { getByText, rerender } = render(
      <Wrapper>
        <CandidateSelectionList
          students={students}
          selected={selected}
          activeRole="mother"
          onToggle={onToggle}
        />
      </Wrapper>,
    );

    fireEvent.press(getByText('Alice'));
    expect(onToggle).toHaveBeenCalledWith('1', 'mother');

    // simulate state update by rerendering
    rerender(
      <Wrapper>
        <CandidateSelectionList
          students={students}
          selected={selected}
          activeRole="mother"
          onToggle={onToggle}
        />
      </Wrapper>,
    );
    expect(getByText('Mother')).toBeTruthy();
  });
});
