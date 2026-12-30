import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import QuizScreen from '@/app/(main)/hub/courses/quiz';
import RegisterCourseScreen from '@/app/(main)/hub/register-course';
import AttendanceScreen from '@/components/AttendanceScreen';
import RecordingCommentsSection from '@/components/composite/recording/RecordingCommentsSection';
import { useMyCourses } from '@/hooks/useMyCourses';
import type { OpenCourseRun } from '@/schemas/course-runs';
import { recordingCommentSchema } from '@/schemas/courses';
import type { LearnerQuiz, QuizAttempt } from '@/schemas/quizzes';
import { markAttendanceQR } from '@/services/attendance';
import { listOpenCourseRuns, registerForCourseRun } from '@/services/course-runs';
import { getMyCourses } from '@/services/courses';
import { createRecordingComment, listRecordingComments } from '@/services/courses/recordings';
import { listMyQuizAttempts, submitQuizAttempt, getWeekQuiz } from '@/services/quizzes';
import { getRecordingCommentReactions } from '@/services/reactions';
import { queryWrapper } from '../helpers/query';

const mockPush = jest.fn();
let mockScanned = '';
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush }),
  useLocalSearchParams: () => ({ weekId: 'w1' }),
}));
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 't' }) }));
jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({ mode: 'light', spacing: { 4: 16 }, colors: new Proxy({}, { get: () => '#111111' }) }),
}));
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0 }) }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: { children: React.ReactNode }) => children }));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));
jest.mock('@/components/primitives/Card', () => ({ children }: { children: React.ReactNode }) => children);
jest.mock('@/components/primitives/Button', () => ({ title, onPress, disabled }: any) => {
  const { Pressable, Text } = require('react-native');
  return <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}><Text>{title}</Text></Pressable>;
});
jest.mock('@/components/QRScanner', () => ({ onScan }: { onScan: (text: string) => void }) => {
  const { Pressable, Text } = require('react-native');
  return <Pressable onPress={() => onScan(mockScanned)}><Text>camera</Text></Pressable>;
});
jest.mock('@/services/attendance');
jest.mock('@/services/course-runs');
jest.mock('@/services/courses');
jest.mock('@/services/courses/recordings');
jest.mock('@/services/quizzes');
jest.mock('@/services/reactions');

const run = (over: Partial<OpenCourseRun> = {}): OpenCourseRun => ({
  id: 'run1', course_id: 'c1', course_title: 'Faith', ec_year: 2019, can_register: true, registered: false, ...over,
});
const registration = { run_id: 'run1', course_id: 'c1', already_registered: false };
let alert: jest.SpyInstance;

beforeEach(() => {
  jest.resetAllMocks();
  alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  jest.mocked(getMyCourses).mockResolvedValue({ items: [] });
  jest.mocked(listOpenCourseRuns).mockResolvedValue([run()]);
  jest.mocked(getRecordingCommentReactions).mockResolvedValue({
    total_reactions: 0,
    user_reaction: null,
    reaction_counts: {},
  });
});

function MyCourseCount() {
  const { Text } = require('react-native');
  return <Text>{`mine: ${useMyCourses().items.length}`}</Text>;
}

describe('course registration', () => {
  it('refreshes my courses and the open list after registering', async () => {
    jest.mocked(registerForCourseRun).mockResolvedValue(registration);
    const view = render(<><RegisterCourseScreen /><MyCourseCount /></>, queryWrapper());
    const button = await view.findByText('Register');
    await view.findByText('mine: 0');

    jest.mocked(listOpenCourseRuns).mockResolvedValue([run({ registered: true })]);
    jest.mocked(getMyCourses).mockResolvedValue({
      items: [{ course_id: 'c1', code: 'CRS-1', title: 'Faith', status: 'active', completed_at: null }],
    });
    await act(async () => { fireEvent.press(button); });

    await view.findByText('Registered');
    await view.findByText('mine: 1');
    expect(registerForCourseRun).toHaveBeenCalledWith('t', { run_id: 'run1' });
  });

  it('treats a second registration as success, and explains a refusal', async () => {
    const view = render(<RegisterCourseScreen />, queryWrapper());
    await view.findByText('Register');

    jest.mocked(registerForCourseRun).mockResolvedValueOnce({ ...registration, already_registered: true });
    await act(async () => { fireEvent.press(view.getByText('Register')); });
    expect(alert).toHaveBeenLastCalledWith('Already registered', expect.any(String));

    jest.mocked(registerForCourseRun).mockRejectedValueOnce({ message: 'registration_closed', status: 403 });
    await waitFor(() => view.getByText('Register'));
    await act(async () => { fireEvent.press(view.getByText('Register')); });
    expect(alert).toHaveBeenLastCalledWith('Not registered', 'Registration for this course is closed.');
  });

  it('offers no button for another batch', async () => {
    jest.mocked(listOpenCourseRuns).mockResolvedValue([run({ can_register: false, batch_year: 2016 })]);
    const view = render(<RegisterCourseScreen />, queryWrapper());
    await view.findByText('Not open to your batch');
    expect(view.queryByText('Register')).toBeNull();
  });
});

describe('scanning a registration code at attendance', () => {
  async function scan(text: string) {
    mockScanned = text;
    const view = render(<AttendanceScreen />, queryWrapper());
    fireEvent.press(view.getByText('Start Scanning'));
    await act(async () => { fireEvent.press(view.getByText('camera')); });
  }

  it('registers the student instead of checking in', async () => {
    jest.mocked(registerForCourseRun).mockResolvedValue(registration);
    await scan('run:run1');
    expect(registerForCourseRun).toHaveBeenCalledWith('t', { qr_code: 'run:run1' });
    expect(markAttendanceQR).not.toHaveBeenCalled();
    expect(alert).toHaveBeenLastCalledWith('Registered', expect.any(String));
  });

  it('sends an old course code to the open courses', async () => {
    jest.mocked(markAttendanceQR).mockRejectedValue({ message: 'course_qr_is_for_registration', status: 400 });
    await scan('course:c1');
    const [title, , buttons] = alert.mock.calls[0];
    expect(title).toBe('Course Registration Code');
    buttons[1].onPress();
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/register-course');
  });

  it('sends HTTP 410 use_course_run_registration_qr to course registration', async () => {
    jest.mocked(markAttendanceQR).mockRejectedValue({
      code: 'use_course_run_registration_qr',
      message: 'Please use the course run registration QR code.',
      status: 410,
    });
    await scan('course:c1');
    const [title, , buttons] = alert.mock.calls[0];
    expect(title).toBe('Course Registration Code');
    buttons[1].onPress();
    expect(mockPush).toHaveBeenCalledWith('/(main)/hub/register-course');
  });
});

describe('quiz', () => {
  const quiz: LearnerQuiz = {
    quiz: { id: 'q1', week_id: 'w1', title: 'Week 1 quiz', passing_score: 2 },
    questions: [
      { id: 'n1', question_type: 'multiple_choice', prompt: 'Pick', options: ['A', 'B'], points: 1, sequence: 1 },
      { id: 'n2', question_type: 'multi_select', prompt: 'Pick many', options: ['X', 'Y'], points: 1, sequence: 2 },
      { id: 'n3', question_type: 'short_answer', prompt: 'Write', options: [], points: 1, sequence: 3 },
    ],
    max_attempts: 2, remaining_attempts: 2, status: 'not_started',
  };
  const attempt: QuizAttempt = { attempt_id: 'a1', quiz_id: 'q1', score: 3, max_score: 3, passed: true, attempt_number: 1 };
  const answers = { n1: 'A', n2: ['Y', 'X'], n3: 'grace' };

  async function openAndAnswer() {
    jest.mocked(getWeekQuiz).mockResolvedValue(quiz);
    jest.mocked(listMyQuizAttempts).mockResolvedValue([]);
    const view = render(<QuizScreen />, queryWrapper());
    fireEvent.press(await view.findByText('A'));
    fireEvent.press(view.getByText('Y'));
    fireEvent.press(view.getByText('X'));
    fireEvent.changeText(view.getByLabelText('Answer to question 3'), 'grace');
    return view;
  }

  it('keeps the answers when the submit fails, and sends them again', async () => {
    const view = await openAndAnswer();
    jest.mocked(submitQuizAttempt).mockRejectedValueOnce(new TypeError('Network request failed'));
    await act(async () => { fireEvent.press(view.getByText('Submit')); });

    expect(alert).toHaveBeenLastCalledWith('Not submitted', expect.stringContaining('Your answers are still here.'));
    expect(view.getByLabelText('Answer to question 3').props.value).toBe('grace');

    jest.mocked(submitQuizAttempt).mockResolvedValueOnce(attempt);
    jest.mocked(listMyQuizAttempts).mockResolvedValue([attempt]);
    jest.mocked(getWeekQuiz).mockResolvedValue({ ...quiz, status: 'passed', remaining_attempts: 1 });
    await act(async () => { fireEvent.press(view.getByText('Submit')); });

    expect(submitQuizAttempt).toHaveBeenLastCalledWith('t', 'q1', answers);
    await view.findByText('Attempt 1: 3 of 3 (passed)');
    await waitFor(() => expect(view.queryByText('Submit')).toBeNull());
  });

  it('sends one attempt for a double tap', async () => {
    const view = await openAndAnswer();
    let finish: (value: QuizAttempt) => void = () => {};
    jest.mocked(submitQuizAttempt).mockReturnValue(new Promise(resolve => { finish = resolve; }));
    const button = view.getByText('Submit');
    await act(async () => { fireEvent.press(button); fireEvent.press(button); });
    await act(async () => { finish(attempt); });
    expect(submitQuizAttempt).toHaveBeenCalledTimes(1);
  });
});

describe('recording comments', () => {
  const comment = (id: string, body: string, reply_count = 0) => ({
    id, recording_id: 'r1', student_id: 's1', body, sentiment: 'neutral', created_at: new Date(), reply_count,
  });

  it('shows comments and replies, and posts a reply', async () => {
    jest.mocked(listRecordingComments).mockImplementation(async (_token, _id, { parentId }) => ({
      comments: parentId ? [comment('k2', 'a reply')] : [comment('k1', 'root', 1)], next_cursor: null, has_more: false,
    }));
    const view = render(<RecordingCommentsSection recordingId="r1" />, queryWrapper());
    fireEvent.press(await view.findByText('View 1 reply'));
    await view.findByText('a reply');

    fireEvent.press(view.getAllByText('Reply')[0]);
    fireEvent.changeText(view.getByPlaceholderText('Reply…'), 'thanks');
    await act(async () => { fireEvent.press(view.getByText('Post')); });
    expect(createRecordingComment).toHaveBeenCalledWith('t', 'r1', { body: 'thanks', parentId: 'k1' });
    await waitFor(() => expect(view.getByPlaceholderText('Add a comment…').props.value).toBe(''));
  });

  it('accepts optional author_name and renders it when present', async () => {
    const base = {
      id: 'k1',
      recording_id: 'r1',
      student_id: 's1',
      body: 'Helpful talk',
      sentiment: 'neutral',
      created_at: new Date().toISOString(),
    };
    expect(recordingCommentSchema.parse({ ...base, author_name: 'Abebe Kebede' }).author_name).toBe('Abebe Kebede');
    expect(recordingCommentSchema.parse({ ...base, author_name: null }).author_name).toBeNull();
    expect(recordingCommentSchema.parse(base).author_name).toBeUndefined();

    jest.mocked(listRecordingComments).mockResolvedValueOnce({
      comments: [{ ...comment('k1', 'Helpful talk'), author_name: 'Abebe Kebede' }],
      next_cursor: null,
      has_more: false,
    });
    const view = render(<RecordingCommentsSection recordingId="r1" />, queryWrapper());
    await view.findByText('Abebe Kebede');
    await view.findByText('Helpful talk');
  });
});
