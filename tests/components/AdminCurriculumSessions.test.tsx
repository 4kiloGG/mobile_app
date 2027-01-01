import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Alert } from 'react-native';

import AdminCourseCurriculum from '@/app/(main)/(admin)/courses/(course)/curriculum';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getCourseOfferings, getOfferingSchedule } from '@/services/courses';
import { createBlock, listChapters } from '@/services/courses/curriculum-admin';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
}));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({ token: 'tok', isAdmin: true, user: { id: 'u1', role: 'admin' } }),
}));
jest.mock('@/contexts/AdminCourseContext', () => ({ useAdminCourse: () => ({ courseId: 'c-1' }) }));
jest.mock('@/hooks/useResourceProgress', () => ({ useResourceProgress: () => ({}) }));
jest.mock('@/services/courses', () => ({
  getCourseOfferings: jest.fn(),
  getOfferingSchedule: jest.fn(),
  setWeekPublish: jest.fn(),
}));
jest.mock('@/services/courses/curriculum-admin', () => ({
  listChapters: jest.fn(),
  createChapter: jest.fn(),
  createWeek: jest.fn(),
  createSession: jest.fn(),
  createBlock: jest.fn(),
}));
jest.mock('@/app/(main)/hub/courses/components/OfferingSummaryCard', () => ({ __esModule: true, default: () => null }));
jest.mock('@/components/admin/WeekQuizManager', () => ({ __esModule: true, default: () => null }));

const week = (n: number, session?: string) => ({
  week: { id: `w${n}`, week_number: n, title: null, is_published: true },
  sessions: session
    ? [{
      session: { id: `s${n}`, session_title: session, sequence_in_week: 1 },
      chapter: { id: 'ch1', title: 'Who is God' },
      blocks: [],
    }]
    : [],
});

beforeEach(() => {
  jest.mocked(listChapters).mockResolvedValue([]);
  jest.mocked(getCourseOfferings).mockResolvedValue([{ id: 'off-1', label: 'Friday group' }] as any);
  jest.mocked(getOfferingSchedule).mockResolvedValue({ weeks: [week(1, 'The Trinity'), week(2, 'Creation'), week(3)] } as any);
});

it('shows the saved sessions of the chosen week', async () => {
  render(<ThemeProvider><AdminCourseCurriculum /></ThemeProvider>);
  await waitFor(() => expect(screen.getByText('The Trinity')).toBeTruthy());
  expect(screen.queryByText('Creation')).toBeNull();

  fireEvent.press(screen.getByText('Week 2'));
  expect(screen.getByText('Creation')).toBeTruthy();
  expect(screen.queryByText('The Trinity')).toBeNull();
});

it('adds a block to the first session, and explains when the week has none', async () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  render(<ThemeProvider><AdminCourseCurriculum /></ThemeProvider>);
  await waitFor(() => expect(screen.getByText('The Trinity')).toBeTruthy());

  fireEvent.press(screen.getByText('+ Block'));
  await act(async () => { fireEvent.press(screen.getByText('Save')); });
  expect(createBlock).toHaveBeenCalledWith('s1', expect.anything(), 'tok');

  fireEvent.press(screen.getByText('Week 3'));
  fireEvent.press(screen.getByText('+ Block'));
  await act(async () => { fireEvent.press(screen.getByText('Save')); });
  expect(createBlock).toHaveBeenCalledTimes(1);
  expect(alert).toHaveBeenCalledWith('Validation', 'Add or choose a session first.');
});
