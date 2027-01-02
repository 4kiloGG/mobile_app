import React from 'react';
import { Animated } from 'react-native';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import CompleteProfileForm from '../components/forms/CompleteProfileForm';
import { ThemeProvider } from '../contexts/ThemeContext';

jest.mock('../services/profile', () => ({
  updateMyProfile: jest.fn().mockResolvedValue({
    profile: { user_id: 'u', phone: '+251911111111', academic_year: 'freshman', department: 'computer_science' },
    profile_complete: true,
  }),
}));

jest.mock('../components/forms/ProfilePhotoPicker', () => {
  const { Pressable, Text } = require('react-native');
  return function MockProfilePhotoPicker({ onChange }: { onChange: (val: any) => void }) {
    return (
      <Pressable onPress={() => onChange({ path: 'avatars/u.jpg', url: 'https://cdn.example.com/u.jpg' })}>
        <Text>Mock Pick Photo</Text>
      </Pressable>
    );
  };
});

jest.mock('../components/primitives/Select', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return function MockSelect({ placeholder, options, onChange }: any) {
    return (
      <Pressable onPress={() => onChange(options?.[0]?.value ?? '')}>
        <Text>{placeholder}</Text>
      </Pressable>
    );
  };
});

const onSubmit = jest.fn().mockResolvedValue(undefined);

describe('CompleteProfileForm', () => {
  beforeEach(() => {
    onSubmit.mockClear();
  });

  test('validation errors on empty submit', async () => {
    const { getByText } = render(
      <ThemeProvider>
        <CompleteProfileForm onSubmit={onSubmit} animationValue={new Animated.Value(1)} />
      </ThemeProvider>
    );
    fireEvent.press(getByText('Complete Profile'));
    await waitFor(() => {
      expect(getByText(/phone too short/i)).toBeTruthy();
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  test('successful submit calls onSubmit', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ThemeProvider>
        <CompleteProfileForm onSubmit={onSubmit} animationValue={new Animated.Value(1)} />
      </ThemeProvider>
    );
    fireEvent.press(getByText('Mock Pick Photo'));
    fireEvent.changeText(getByPlaceholderText('Enter your phone number'), '+251911111111');
    fireEvent.press(getByText('Select your batch year'));
    fireEvent.press(getByText('Select your department'));
    fireEvent.press(getByText('Select your gender'));
    fireEvent.press(getByText('Select your language'));
    fireEvent.press(getByText('Complete Profile'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  test('keeps the batch chosen at sign-up instead of asking again', async () => {
    const { getByText, queryByText, getByPlaceholderText } = render(
      <ThemeProvider>
        <CompleteProfileForm onSubmit={onSubmit} animationValue={new Animated.Value(1)} assignedBatchYear={2017} />
      </ThemeProvider>
    );
    expect(getByText(/^Batch 2017/)).toBeTruthy();
    expect(queryByText('Select your batch year')).toBeNull();

    fireEvent.press(getByText('Mock Pick Photo'));
    fireEvent.changeText(getByPlaceholderText('Enter your phone number'), '+251911111111');
    fireEvent.press(getByText('Select your department'));
    fireEvent.press(getByText('Select your gender'));
    fireEvent.press(getByText('Select your language'));
    fireEvent.press(getByText('Complete Profile'));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ batch_year: 2017 }));
    });
  });
});
