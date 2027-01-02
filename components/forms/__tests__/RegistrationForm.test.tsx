import React from 'react';
import { Animated } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import RegistrationForm from '../RegistrationForm';
import { ThemeProvider } from '../../../contexts/ThemeContext';

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: jest.fn(), push: jest.fn() }),
}));

jest.mock('../../../services/registration', () => ({
  registerStudent: jest.fn().mockResolvedValue({ ok: true })
}));

const registerStudent = require('../../../services/registration').registerStudent as jest.Mock;

describe('RegistrationForm', () => {
  beforeEach(() => {
    registerStudent.mockClear();
  });

  it('shows validation errors for empty submit', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ThemeProvider>
        <RegistrationForm animationValue={new Animated.Value(1)} />
      </ThemeProvider>
    );
    fireEvent.press(getByText('Create Account'));
    await waitFor(() => {
      expect(registerStudent).not.toHaveBeenCalled();
    });
    expect(getByPlaceholderText('Enter your full name').props.value).toBe('');
  });

  it('submits valid form', async () => {
    const { getByPlaceholderText, getByText } = render(
      <ThemeProvider>
        <RegistrationForm animationValue={new Animated.Value(1)} />
      </ThemeProvider>
    );
    fireEvent.changeText(getByPlaceholderText('Enter your full name'), 'John Doe');
    fireEvent.changeText(getByPlaceholderText('name.ugr-1234-16@aau.edu.et'), 'john.ugr-1326-16@aau.edu.et');
    fireEvent.changeText(getByPlaceholderText('Create a strong password'), 'Secret123!');
    fireEvent.press(getByText('Create Account'));
    await waitFor(() => expect(registerStudent).toHaveBeenCalled());
  });
});
