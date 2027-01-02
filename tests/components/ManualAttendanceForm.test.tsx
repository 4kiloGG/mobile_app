import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

import ManualAttendanceForm, { type ForcedTarget } from '@/components/ManualAttendanceForm';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { apiGet } from '@/services/api/client';
import { getMarkingRoster, markAttendanceManual } from '@/services/attendance';
import { getCourseOfferings } from '@/services/courses';
import { listUpcomingEvents } from '@/services/events/events';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('@/services/attendance', () => ({ getMarkingRoster: jest.fn(), markAttendanceManual: jest.fn() }));
jest.mock('@/services/courses', () => ({ getCourseOfferings: jest.fn() }));
jest.mock('@/services/events/events', () => ({ listUpcomingEvents: jest.fn() }));
jest.mock('@/services/api/client', () => ({ ...jest.requireActual('@/services/api/client'), apiGet: jest.fn() }));

const client = new QueryClient();
const roster = (students: any[], weeks: any[] = []): any => ({ students, weeks });
// A new target object each time, as the screens pass it.
const form = (target: ForcedTarget | undefined = { type: 'offering', id: 'off-1', week_id: 'w1', title: 'Friday group · Week 1' }) => (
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

it('says the weeks failed to load, rather than that there are none', async () => {
  jest.mocked(getMarkingRoster)
    .mockRejectedValueOnce(new Error('No connection'))
    .mockResolvedValueOnce(roster([], [{ id: 'w1', week_number: 1 }]));
  render(form({ type: 'offering', id: 'off-1', title: 'Friday group' }));

  expect(await screen.findByText('No connection')).toBeTruthy();
  expect(screen.queryByText('This offering has no weeks yet.')).toBeNull();
  fireEvent.press(screen.getByText('Try again'));
  expect(await screen.findByText('Week 1')).toBeTruthy();
});

it('lists students for an event', async () => {
  jest.mocked(getMarkingRoster).mockResolvedValue(roster([{ id: 's1', full_name: 'Abel' }]));
  render(form({ type: 'event', id: 'ev-1', title: 'Vigil' }));

  expect(await screen.findByText('Abel')).toBeTruthy();
  expect(getMarkingRoster).toHaveBeenCalledWith('tok', { event_id: 'ev-1' });
});

describe('switching to another target', () => {
  const open = () => render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <ManualAttendanceForm visible onClose={jest.fn()} token="tok" />
      </ThemeProvider>
    </QueryClientProvider>,
  );
  const held = () => {
    let release: (value: any) => void = () => {};
    let fail: (error: Error) => void = () => {};
    const promise = new Promise<any>((resolve, reject) => { release = resolve; fail = reject; });
    return { promise, release, fail };
  };

  beforeEach(() => {
    jest.mocked(apiGet).mockResolvedValue({ items: [{ id: 'c1', code: 'BIB-1', title: 'Bible', status: 'active' }] } as any);
    jest.mocked(listUpcomingEvents).mockResolvedValue({
      items: [{ id: 'A', title: 'Vigil', starts_at: '2027-01-05T10:00:00Z' }, { id: 'B', title: 'Retreat', starts_at: '2027-01-06T10:00:00Z' }],
    } as any);
    jest.mocked(getCourseOfferings).mockResolvedValue([{ id: 'off-1', label: 'Friday' }, { id: 'off-2', label: 'Sunday' }] as any);
  });

  it('never marks the students chosen for one event in another', async () => {
    const second = held();
    jest.mocked(getMarkingRoster)
      .mockResolvedValueOnce(roster([{ id: 's1', full_name: 'Abel' }, { id: 's2', full_name: 'Sara' }]))
      .mockReturnValueOnce(second.promise);
    jest.mocked(markAttendanceManual).mockResolvedValue([{ student_id: 's2', outcome: 'marked' }] as any);
    open();
    fireEvent.press(screen.getByText('Event'));
    fireEvent.press(await screen.findByText('Vigil'));
    fireEvent.press(await screen.findByText('Abel'));
    expect(screen.getByText('Mark Attendance')).toBeTruthy();

    fireEvent.press(screen.getByText('Retreat'));
    // The new list is still loading: nobody is chosen, nobody can be chosen, nothing can be sent.
    expect(screen.getByText(/0 selected\)/)).toBeTruthy();
    expect(screen.queryByText('Abel')).toBeNull();
    fireEvent.press(screen.getByText('Select All Visible'));
    expect(screen.queryByText('Mark Attendance')).toBeNull();

    await act(async () => { second.release(roster([{ id: 's1', full_name: 'Abel' }, { id: 's2', full_name: 'Sara' }])); });
    expect(screen.queryByText('Mark Attendance')).toBeNull();
    fireEvent.press(screen.getByText('Sara'));
    await act(async () => { fireEvent.press(screen.getByText('Mark Attendance')); });
    expect(markAttendanceManual).toHaveBeenCalledTimes(1);
    expect(markAttendanceManual).toHaveBeenCalledWith('tok', { event_id: 'B', student_ids: ['s2'] });
  });

  it('clears the choice for another week, and the weeks for another offering', async () => {
    const other = held();
    const weeks = [{ id: 'w1', week_number: 1 }, { id: 'w2', week_number: 2 }];
    jest.mocked(getMarkingRoster).mockImplementation((_token, target: any) =>
      target.course_offering_id === 'off-2' ? other.promise : Promise.resolve(roster([{ id: 's1', full_name: 'Abel' }], weeks)));
    open();
    fireEvent.press(screen.getByText('Course Week'));
    fireEvent.press(await screen.findByText('BIB-1'));
    fireEvent.press(await screen.findByText('Week 1'));
    fireEvent.press(await screen.findByText('Abel'));
    expect(screen.getByText('Mark Attendance')).toBeTruthy();

    fireEvent.press(screen.getByText('Week 2'));
    expect(await screen.findByText('Abel')).toBeTruthy();
    expect(screen.queryByText('Mark Attendance')).toBeNull();

    // Week 1 and 2 belong to the Friday group, so they must not be offered for Sunday while its weeks load.
    fireEvent.press(screen.getByText('Sunday'));
    expect(screen.queryByText('Week 1')).toBeNull();
    await act(async () => { other.release(roster([], [{ id: 'w9', week_number: 9 }])); });
    expect(screen.getByText('Week 9')).toBeTruthy();
  });

  it('keeps the choice, but waits, while the same list loads again', async () => {
    const again = held();
    jest.mocked(getMarkingRoster)
      .mockResolvedValueOnce(roster([{ id: 's1', full_name: 'Abel' }]))
      .mockReturnValueOnce(again.promise);
    const sheet = (token: string) => (
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <ManualAttendanceForm visible onClose={jest.fn()} token={token} forcedTarget={{ type: 'event', id: 'A', title: 'Vigil' }} />
        </ThemeProvider>
      </QueryClientProvider>
    );
    const view = render(sheet('tok'));
    fireEvent.press(await screen.findByText('Abel'));
    view.rerender(sheet('renewed'));
    await act(async () => { fireEvent.press(screen.getByText('Mark Attendance')); });
    expect(markAttendanceManual).not.toHaveBeenCalled();
    await act(async () => { again.release(roster([{ id: 's1', full_name: 'Abel' }])); });
    expect(screen.getByText(/1 selected\)/)).toBeTruthy();
  });

  it('drops the choice when the same list fails to load again, and sends nothing until it is back', async () => {
    const again = held();
    jest.mocked(getMarkingRoster)
      .mockResolvedValueOnce(roster([{ id: 's1', full_name: 'Abel' }]))
      .mockReturnValueOnce(again.promise)
      .mockResolvedValueOnce(roster([{ id: 's1', full_name: 'Abel' }]));
    const sheet = (token: string) => (
      <QueryClientProvider client={client}>
        <ThemeProvider>
          <ManualAttendanceForm visible onClose={jest.fn()} token={token} forcedTarget={{ type: 'event', id: 'A', title: 'Vigil' }} />
        </ThemeProvider>
      </QueryClientProvider>
    );
    const view = render(sheet('tok'));
    fireEvent.press(await screen.findByText('Abel'));
    view.rerender(sheet('renewed'));
    await act(async () => { again.fail(new Error('No connection')); });

    expect(screen.getByText('No connection')).toBeTruthy();
    expect(screen.getByText(/0 selected\)/)).toBeTruthy();
    expect(screen.queryByText('Mark Attendance')).toBeNull();

    fireEvent.press(screen.getByText('Try again'));
    expect(await screen.findByText('Abel')).toBeTruthy();
    expect(screen.queryByText('Mark Attendance')).toBeNull();
    expect(markAttendanceManual).not.toHaveBeenCalled();
  });
});
