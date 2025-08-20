import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CompleteProfileForm from '../components/forms/CompleteProfileForm';

jest.mock('../services/profile', () => ({
  updateMyProfile: jest.fn().mockResolvedValue({ profile: { user_id: 'u', phone: '+251911111111', academic_year: 'freshman', department: 'cs' }, profile_complete: true })
}));

const onSubmit = jest.fn().mockResolvedValue(undefined);

describe('CompleteProfileForm', () => {
  test('validation errors on empty submit', async () => {
  const { getByText } = render(<CompleteProfileForm onSubmit={onSubmit} />);
  const submit = getByText('Save');
    fireEvent.press(submit);
    await waitFor(() => {
      expect(getByText(/phone/i)).toBeTruthy();
    });
  });

  test('successful submit calls onSuccess', async () => {
  const { getByText, getByPlaceholderText } = render(<CompleteProfileForm onSubmit={onSubmit} />);
  const phoneInput = getByPlaceholderText('Phone (e.g. +1 555 123 4567)');
    fireEvent.changeText(phoneInput, '+251911111111');
    // Simulate selecting academic year and department by directly setting state via pressing label
    // (If Select component uses a modal, you can abstract test or mock it.)
    onSubmit.mockClear();
    fireEvent.press(getByText('Save'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });
  });
});
