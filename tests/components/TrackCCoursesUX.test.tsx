import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';

import WeekQuizScreen from '@/app/(main)/hub/courses/quiz';
import MyCoursesScreen from '@/app/(main)/hub/my-courses';
import RecordingScreen from '@/app/(main)/hub/recording';
import RegisterCourseScreen from '@/app/(main)/hub/register-course';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { useCourseRegistration, useOpenCourseRuns } from '@/hooks/useCourseRegistration';
import { useMyCourses } from '@/hooks/useMyCourses';
import { useRecording } from '@/hooks/useRecordings';
import { useWeekQuiz } from '@/hooks/useWeekQuiz';
import { playAudio } from '@/utils/AudioManager';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
const mockBack = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: mockBack }),
  useLocalSearchParams: () => ({ weekId: 'w1', id: 'rec1' }),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({
  Ionicons: () => null,
}));
jest.mock('expo-linear-gradient', () => ({
  LinearGradient: ({ children }: any) => children,
}));
jest.mock('@miblanchard/react-native-slider', () => ({
  Slider: () => null,
}));
jest.mock('@/components/QRScanner', () => () => null);
jest.mock('@/components/composite/recording/RecordingCommentsSection', () => {
  const { Text } = require('react-native');
  return () => <Text>Comments Mounted</Text>;
});
jest.mock('@/contexts/CourseContext', () => ({
  useCourseContext: () => ({ setCourse: jest.fn() }),
}));
jest.mock('@/hooks/useMyCourses');
jest.mock('@/hooks/useCourseRegistration');
jest.mock('@/hooks/useWeekQuiz');
jest.mock('@/hooks/useRecordings');
jest.mock('@/utils/AudioCache', () => ({
  getAudioState: jest.fn().mockResolvedValue(null),
}));
jest.mock('@/utils/AudioManager', () => ({
  getCurrentAudioUrl: jest.fn().mockReturnValue(null),
  getCurrentSound: jest.fn().mockReturnValue(null),
  playAudio: jest.fn().mockResolvedValue(undefined),
  pauseAudio: jest.fn().mockResolvedValue(undefined),
  resumeAudio: jest.fn().mockResolvedValue(undefined),
}));

const Wrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { wrapper: QW } = queryWrapper();
  return (
    <ThemeProvider>
      <QW>{children}</QW>
    </ThemeProvider>
  );
};

describe('Track C courses UX', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('MyCoursesScreen shows loading skeleton, live search, status badges, and empty CTA', () => {
    jest.mocked(useMyCourses).mockReturnValueOnce({
      items: [],
      loading: true,
      refreshing: false,
      error: null,
      refresh: jest.fn(),
    } as any);
    const loadingView = render(<MyCoursesScreen />, { wrapper: Wrap });
    expect(loadingView.getByLabelText('Loading')).toBeTruthy();

    jest.mocked(useMyCourses).mockReturnValueOnce({
      items: [],
      loading: false,
      refreshing: false,
      error: null,
      refresh: jest.fn(),
    } as any);
    const emptyView = render(<MyCoursesScreen />, { wrapper: Wrap });
    fireEvent.press(emptyView.getByRole('button', { name: 'Browse Open Courses' }));
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/register-course');

    jest.mocked(useMyCourses).mockReturnValue({
      items: [
        { course_id: 'c1', code: 'CRS-1', title: 'Doctrine', status: 'active', completed_at: null },
        { course_id: 'c2', code: 'CRS-2', title: 'History', status: 'archived', completed_at: null },
      ],
      loading: false,
      refreshing: false,
      error: null,
      refresh: jest.fn(),
    } as any);
    const listView = render(<MyCoursesScreen />, { wrapper: Wrap });
    expect(listView.getByText('Active')).toBeTruthy();
    expect(listView.getByText('Completed / Archived')).toBeTruthy();

    fireEvent.changeText(listView.getByLabelText('Search my courses'), 'history');
    expect(listView.queryByText(/Doctrine/)).toBeNull();
    expect(listView.getByText(/History/)).toBeTruthy();
  });

  it('RegisterCourseScreen filters open runs and shows StatusBadge states', () => {
    jest.mocked(useCourseRegistration).mockReturnValue({
      register: jest.fn(),
      registering: false,
    } as any);
    jest.mocked(useOpenCourseRuns).mockReturnValue({
      data: [
        { id: 'r1', course_id: 'c1', course_title: 'Psalms', course_code: 'CRS-10', ec_year: 2019, batch_year: 2017, can_register: true, registered: false },
        { id: 'r2', course_id: 'c2', course_title: 'Genesis', course_code: 'CRS-20', ec_year: 2019, batch_year: 2016, can_register: false, registered: false },
      ],
      error: null,
      isLoading: false,
      isRefetching: false,
      refetch: jest.fn(),
    } as any);

    const view = render(<RegisterCourseScreen />, { wrapper: Wrap });
    expect(view.getByText('Psalms')).toBeTruthy();
    expect(view.getByText('Not open to your batch')).toBeTruthy();

    fireEvent.changeText(view.getByLabelText('Search open courses'), 'psalms');
    expect(view.queryByText('Genesis')).toBeNull();
    expect(view.getByText('Psalms')).toBeTruthy();
  });

  it('WeekQuizScreen displays answered progress counter and attempt badges', () => {
    jest.mocked(useWeekQuiz).mockReturnValue({
      quiz: {
        data: {
          quiz: { id: 'q1', week_id: 'w1', title: 'Week 1 Quiz', passing_score: 1 },
          questions: [
            { id: 'n1', question_type: 'multiple_choice', prompt: 'Q1', options: ['A', 'B'], points: 1, sequence: 1 },
            { id: 'n2', question_type: 'short_answer', prompt: 'Q2', options: [], points: 2, sequence: 2 },
          ],
          max_attempts: 2,
          remaining_attempts: 1,
          status: 'failed',
        },
        error: null,
        refetch: jest.fn(),
      },
      attempts: {
        data: [{ attempt_id: 'a1', quiz_id: 'q1', score: 0, max_score: 3, passed: false, attempt_number: 1 }],
        error: null,
        refetch: jest.fn(),
      },
      answers: { n1: 'A' },
      setAnswer: jest.fn(),
      complete: false,
      canAttempt: true,
      submit: jest.fn(),
      submitting: false,
    } as any);

    const view = render(<WeekQuizScreen />, { wrapper: Wrap });
    expect(view.getByRole('header', { name: 'Week 1 Quiz' })).toBeTruthy();
    expect(view.getByText('Answered 1 of 2')).toBeTruthy();
    expect(view.getByText('50%')).toBeTruthy();
    expect(view.getByText('Not passed')).toBeTruthy();
  });

  it('RecordingScreen renders LoadError retry, accessible playback controls, and comments', async () => {
    const refetch = jest.fn();
    jest.mocked(useRecording).mockReturnValueOnce({
      data: undefined,
      error: new Error('boom'),
      isLoading: false,
      refetch,
    } as any);
    const errView = render(<RecordingScreen />, { wrapper: Wrap });
    fireEvent.press(errView.getByRole('button', { name: /Try again|Retry/i }));
    expect(refetch).toHaveBeenCalledTimes(1);

    jest.mocked(useRecording).mockReturnValue({
      data: {
        id: 'rec1',
        course_id: 'c1',
        title: 'Lesson One Audio',
        audio_url: 'https://cdn.example.com/1.mp3',
        session_date: new Date('2026-12-20T00:00:00Z'),
        created_at: new Date('2026-12-20T00:00:00Z'),
      },
      error: null,
      isLoading: false,
      refetch,
    } as any);

    const view = render(<RecordingScreen />, { wrapper: Wrap });
    expect(view.getByRole('header', { name: 'Lesson One Audio' })).toBeTruthy();
    expect(view.getByText('Comments Mounted')).toBeTruthy();

    await act(async () => {
      fireEvent.press(view.getByLabelText('Play recording'));
    });
    expect(playAudio).toHaveBeenCalledWith('https://cdn.example.com/1.mp3', expect.any(Function), 1);

    await act(async () => {
      fireEvent.press(view.getByLabelText('Playback speed 1x'));
    });
    expect(view.getByLabelText('Playback speed 1.25x')).toBeTruthy();
  });
});
