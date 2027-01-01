import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import WeekQuizManager from '@/components/admin/WeekQuizManager';
import {
  createQuizQuestion,
  createWeekQuiz,
  deleteQuizQuestion,
  deleteWeekQuiz,
  getWeekQuizAdmin,
  listQuizAttemptsAdmin,
  updateQuizQuestion,
  updateWeekQuiz,
} from '@/services/quizzes';

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', user: { role: 'course_manager' } }),
}));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    colors: new Proxy({}, { get: () => '#222222' }),
  }),
}));
jest.mock('@/components/primitives/Card', () => ({ children }: any) => children);
jest.mock('@/components/primitives/Button', () => ({ title, onPress, disabled }: any) => {
  const { Pressable, Text } = require('react-native');
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}>
      <Text>{title}</Text>
    </Pressable>
  );
});
jest.mock('@/services/quizzes');

const baseQuiz = {
  id: 'q1',
  week_id: 'w1',
  title: 'Week 1 Quiz',
  description: 'Review',
  passing_score: 60,
  time_limit_minutes: null,
  max_attempts: 2,
  published: false,
};

describe('WeekQuizManager', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creates a quiz, toggles publish, manages questions, views attempts, and deletes quiz', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_t, _m, buttons) => {
      const del = buttons?.find(b => b.text === 'Delete');
      if (del?.onPress) del.onPress();
    });

    jest.mocked(getWeekQuizAdmin).mockResolvedValueOnce(null);
    jest.mocked(createWeekQuiz).mockResolvedValueOnce({ quiz: baseQuiz, questions: [] });
    jest.mocked(updateWeekQuiz).mockResolvedValueOnce({
      quiz: { ...baseQuiz, published: true },
      questions: [{
        id: 'qq1', quiz_id: 'q1', question_type: 'multiple_choice', prompt: 'Who led Israel?',
        options: ['Moses', 'Aaron, his brother'], answer_key: 'Moses', points: 1, sequence: 1,
      }],
    });
    jest.mocked(createQuizQuestion).mockResolvedValueOnce({
      id: 'qq1',
      quiz_id: 'q1',
      question_type: 'multiple_choice',
      prompt: 'Who led Israel?',
      options: ['Moses', 'Aaron, his brother'],
      answer_key: 'Moses',
      points: 1,
      sequence: 1,
    });
    jest.mocked(createQuizQuestion).mockResolvedValueOnce({
      id: 'qq2',
      quiz_id: 'q1',
      question_type: 'true_false',
      prompt: 'Is water wet?',
      options: ['True', 'False'],
      answer_key: 'True',
      points: 1,
      sequence: 2,
    });
    jest.mocked(updateQuizQuestion).mockResolvedValueOnce({
      id: 'qq1',
      quiz_id: 'q1',
      question_type: 'multiple_choice',
      prompt: 'Who led the Exodus?',
      options: ['Moses', 'Aaron, his brother'],
      answer_key: 'Moses',
      points: 2,
      sequence: 1,
    });
    jest.mocked(deleteQuizQuestion).mockResolvedValueOnce(undefined);
    jest.mocked(listQuizAttemptsAdmin).mockResolvedValueOnce([
      {
        attempt_id: 'a1',
        quiz_id: 'q1',
        student_id: 'student-1',
        score: 2,
        max_score: 2,
        passed: true,
        attempt_number: 1,
      },
    ]);
    jest.mocked(deleteWeekQuiz).mockResolvedValueOnce(undefined);

    const view = render(<WeekQuizManager weekId="w1" weekNumber={1} />);

    // Create quiz from empty state
    fireEvent.changeText(await view.findByLabelText('Quiz title'), 'Week 1 Quiz');
    fireEvent.changeText(view.getByLabelText('Pass mark in percent'), '60%');
    fireEvent.changeText(view.getByLabelText('Max attempts'), '2');
    await act(async () => {
      fireEvent.press(view.getByText('Create Quiz'));
    });
    expect(createWeekQuiz).toHaveBeenCalledWith('tok', 'w1', {
      title: 'Week 1 Quiz',
      description: null,
      passing_score: 60,
      max_attempts: 2,
      time_limit_minutes: null,
    });
    await view.findByText('Publish Quiz');
    expect(view.getAllByText('Week 1 Quiz')).toHaveLength(2);

    // An empty quiz stays a draft
    await act(async () => {
      fireEvent.press(view.getByText('Publish Quiz'));
    });
    expect(updateWeekQuiz).not.toHaveBeenCalled();

    // Add multiple choice question
    fireEvent.press(view.getByText('+ Add Question'));
    fireEvent.changeText(view.getByLabelText('Question prompt'), 'Who led Israel?');
    fireEvent.changeText(view.getByLabelText('Question options'), 'Moses\nAaron, his brother');
    fireEvent.press(view.getByLabelText('Correct answer: Moses'));
    await act(async () => {
      fireEvent.press(view.getByText('Save Question'));
    });
    expect(createQuizQuestion).toHaveBeenCalledWith('tok', 'q1', {
      question_type: 'multiple_choice',
      prompt: 'Who led Israel?',
      options: ['Moses', 'Aaron, his brother'],
      answer_key: 'Moses',
      points: 1,
    });
    await view.findByText('1. Who led Israel?');

    // Toggle publish
    await act(async () => {
      fireEvent.press(view.getByText('Publish Quiz'));
    });
    expect(updateWeekQuiz).toHaveBeenCalledWith('tok', 'q1', { published: true });
    await view.findByText('Unpublish Quiz');

    // Add true/false question
    fireEvent.press(view.getByText('+ Add Question'));
    fireEvent.press(view.getByText('True / False'));
    fireEvent.changeText(view.getByLabelText('Question prompt'), 'Is water wet?');
    fireEvent.press(view.getByText('True'));
    await act(async () => {
      fireEvent.press(view.getByText('Save Question'));
    });
    expect(createQuizQuestion).toHaveBeenCalledWith('tok', 'q1', {
      question_type: 'true_false',
      prompt: 'Is water wet?',
      options: ['True', 'False'],
      answer_key: 'True',
      points: 1,
    });
    await view.findByText('2. Is water wet?');

    // Edit question
    fireEvent.press(view.getAllByText('Edit Question')[0]);
    fireEvent.changeText(view.getByLabelText('Question prompt'), 'Who led the Exodus?');
    fireEvent.changeText(view.getByLabelText('Question points'), '2');
    await act(async () => {
      fireEvent.press(view.getByText('Save Question'));
    });
    expect(updateQuizQuestion).toHaveBeenCalledWith('tok', 'qq1', {
      prompt: 'Who led the Exodus?',
      options: ['Moses', 'Aaron, his brother'],
      answer_key: 'Moses',
      points: 2,
    });
    await view.findByText('1. Who led the Exodus?');

    // Delete question
    await act(async () => {
      fireEvent.press(view.getAllByText('Delete Question')[0]);
    });
    expect(deleteQuizQuestion).toHaveBeenCalledWith('tok', 'qq1');
    await waitFor(() => expect(view.queryByText('1. Who led the Exodus?')).toBeNull());

    // View attempts
    await act(async () => {
      fireEvent.press(view.getByText('View Attempts'));
    });
    expect(listQuizAttemptsAdmin).toHaveBeenCalledWith('tok', 'q1');
    await view.findByText('#1 · student-1 · 2 of 2 (100%) · passed');

    // Delete quiz
    await act(async () => {
      fireEvent.press(view.getByText('Delete Quiz'));
    });
    expect(deleteWeekQuiz).toHaveBeenCalledWith('tok', 'w1');
    await view.findByText('Create Quiz');

    alertSpy.mockRestore();
  });

  it('shows the pass mark as a percentage and refuses more than 100', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const question = {
      id: 'qq1', quiz_id: 'q1', question_type: 'true_false' as const, prompt: 'Is water wet?',
      options: ['True', 'False'], answer_key: 'True', points: 5, sequence: 1,
    };
    jest.mocked(getWeekQuizAdmin).mockResolvedValueOnce({ quiz: baseQuiz, questions: [question] });
    const view = render(<WeekQuizManager weekId="w1" weekNumber={1} />);
    expect(await view.findByText(/Pass mark: 60% \(3 of 5 points\)/)).toBeTruthy();

    fireEvent.press(view.getByText('Edit Quiz'));
    fireEvent.changeText(view.getByLabelText('Pass mark in percent'), '101');
    fireEvent.press(view.getByText('Save Quiz'));
    expect(alertSpy).toHaveBeenCalledWith('Validation', expect.stringContaining('0 to 100'));
    expect(updateWeekQuiz).not.toHaveBeenCalled();
    alertSpy.mockRestore();
  });
});
