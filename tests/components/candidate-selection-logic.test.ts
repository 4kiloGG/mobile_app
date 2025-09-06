import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import CandidateSelectionList, { RoleCategory } from '../../components/composite/family/CandidateSelectionList';

const students = [
  { id: '1', full_name: 'Alice', department: 'ENG', academic_year: '2025' },
  { id: '2', full_name: 'Bob', department: 'SCI', academic_year: '2025' },
] as any;

describe('CandidateSelectionList exclusivity', () => {
  it('toggles selection and reflects state', () => {
    const selected = { mother: new Set<string>(), father: new Set<string>(), apostle: new Set<string>() };
    const onToggle = jest.fn((id: string, role: RoleCategory) => {
      // mimic exclusivity logic from screen (simplified for unit test focusing on list UI)
      Object.keys(selected).forEach(r => (selected as any)[r].delete(id));
      (selected as any)[role].add(id);
    });

    const { getByText, rerender } = render(
      <CandidateSelectionList students={students} selected={selected} activeRole="mother" onToggle={onToggle} />
    );

    fireEvent.press(getByText('Alice'));
    expect(onToggle).toHaveBeenCalledWith('1', 'mother');

    // simulate state update
    rerender(<CandidateSelectionList students={students} selected={selected} activeRole="mother" onToggle={onToggle} />);
    expect(getByText('Mother')).toBeTruthy();
  });
});
