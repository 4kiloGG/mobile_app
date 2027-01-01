import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

import ManualAttendanceForm, { type ForcedTarget } from '@/components/ManualAttendanceForm';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { getMarkingRoster, markAttendanceManual } from '@/services/attendance';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('@/services/attendance', () => ({ getMarkingRoster: jest.fn(), markAttendanceManual: jest.fn() }));

const client = new QueryClient();
const roster = (students: any[], weeks: any[] = []): any => ({ students, weeks });
// A new target object each time, as the screens pass it.
const form = (target: ForcedTarget = { type: 'offering', id: 'off-1', week_id: 'w1', title: 'Friday group · Week 1' }) => (
  <QueryClientProvider client={client}>
    <ThemeProvider>
      <ManualAttendanceForm
        visible
        onClose={jest.fn()}
        token="tok"
        forcedTarget={target}
      />
    </ThemeProvider>
  </QueryClientProvider>
);

beforeEach(() => jest.clearAllMocks());

it('names the class, finds a student by member id, and keeps the results when the screen refreshes', async () => {
  jest.mocked(getMarkingRoster).mockResolvedValue(roster([
    { id: 's1', full_name: 'Abel Test', member_id: 'GG-2017-0015', batch_year: 2017 },
    { id: 's2', full_name: 'Abel Test', member_id: 'GG-2019-0003', batch_year: 2019 },
  ]));
  jest.mocked(markAttendanceManual).mockResolvedValue([{ student_id: 's1', outcome: 'marked' }] as any);
  const view = render(form());
  await waitFor(() => expect(screen.getAllByText('Abel Test')).toHaveLength(2));

  fireEvent.changeText(screen.getByPlaceholderText('Search students...'), 'gg-2017');
  expect(screen.getAllByText('Abel Test')).toHaveLength(1);
  fireEvent.press(screen.getByText('Abel Test'));
  expect(screen.getByText(/Friday group · Week 1/)).toBeTruthy();

  await act(async () => { fireEvent.press(screen.getByText('Mark Attendance')); });
  expect(screen.getByText('Marked')).toBeTruthy();

  await act(async () => { view.rerender(form()); });
  expect(screen.getByText('Marked')).toBeTruthy();
  expect(getMarkingRoster).toHaveBeenCalledTimes(1);
  expect(getMarkingRoster).toHaveBeenCalledWith('tok', { course_offering_id: 'off-1', week_id: 'w1' });
});

it('shows who is already marked and leaves them out of a batch selection', async () => {
  jest.mocked(getMarkingRoster).mockResolvedValue(roster([
    { id: 's1', full_name: 'Abel', batch_year: 2019, already_marked: true },
    { id: 's2', full_name: 'Sara', batch_year: 2019, already_marked: false },
  ]));
  render(form());

  expect(await screen.findByText(/Already marked/)).toBeTruthy();
  fireEvent.press(screen.getByText('Batch 2019'));
  expect(screen.getByText(/1 selected\)/)).toBeTruthy();
});

it('asks for the week when the screen has none, and never picks one by itself', async () => {
  jest.mocked(getMarkingRoster).mockResolvedValue(roster(
    [{ id: 's1', full_name: 'Abel' }],
    [{ id: 'w1', week_number: 1 }, { id: 'w2', week_number: 2 }],
  ));
  render(form({ type: 'offering', id: 'off-1', title: 'Friday group' }));

  await screen.findByText('Week 2');
  expect(screen.queryByText('Abel')).toBeNull();
  fireEvent.press(screen.getByText('Week 2'));
  expect(await screen.findByText('Abel')).toBeTruthy();
  expect(getMarkingRoster).toHaveBeenLastCalledWith('tok', { course_offering_id: 'off-1', week_id: 'w2' });
});

it('says why the list is empty, and lets a failed load be tried again', async () => {
  jest.mocked(getMarkingRoster).mockRejectedValueOnce(new Error('No connection')).mockResolvedValueOnce(roster([]));
  render(form());

  expect(await screen.findByText('No connection')).toBeTruthy();
  fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByText('Nobody is registered for this course run yet.')).toBeTruthy();
});

it('lists students for an event', async () => {
  jest.mocked(getMarkingRoster).mockResolvedValue(roster([{ id: 's1', full_name: 'Abel' }]));
  render(form({ type: 'event', id: 'ev-1', title: 'Vigil' }));

  expect(await screen.findByText('Abel')).toBeTruthy();
  expect(getMarkingRoster).toHaveBeenCalledWith('tok', { event_id: 'ev-1' });
});
