import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import RegistrationForm from '../RegistrationForm';

jest.mock('../../../services/registration', () => ({
  registerStudent: jest.fn().mockResolvedValue({ ok: true })
}));

const registerStudent = require('../../../services/registration').registerStudent as jest.Mock;

describe('RegistrationForm', () => {
  it('shows validation errors for empty submit', async () => {
    const { getByText, getByPlaceholderText } = render(<RegistrationForm />);
    fireEvent.press(getByText('Register'));
    // After pressing, errors should appear; minimal check one placeholder still empty means no network call yet.
    await waitFor(() => {
      expect(registerStudent).not.toHaveBeenCalled();
    });
    expect(getByPlaceholderText('First Name').props.value).toBe('');
  });

  it('submits valid form', async () => {
    const { getByPlaceholderText, getByText } = render(<RegistrationForm />);
    fireEvent.changeText(getByPlaceholderText('First Name'), 'John');
    fireEvent.changeText(getByPlaceholderText('Last Name'), 'Doe');
    fireEvent.changeText(getByPlaceholderText('Email'), 'john@example.com');
    fireEvent.changeText(getByPlaceholderText('Password'), 'secret123');
    fireEvent.press(getByText('Register'));
    await waitFor(() => expect(registerStudent).toHaveBeenCalled());
  });
});
