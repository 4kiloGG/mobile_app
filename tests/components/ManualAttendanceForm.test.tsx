import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import React from 'react';

import ManualAttendanceForm from '@/components/ManualAttendanceForm';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { markAttendanceManual } from '@/services/attendance';
import { listAllStudents } from '@/services/families';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('expo-linear-gradient', () => ({ LinearGradient: ({ children }: any) => children }));
jest.mock('@/services/attendance', () => ({ markAttendanceManual: jest.fn() }));
jest.mock('@/services/families', () => ({ listAllStudents: jest.fn() }));

const client = new QueryClient();
// A new target object each time, as the screens pass it.
const form = () => (
  <QueryClientProvider client={client}>
    <ThemeProvider>
      <ManualAttendanceForm
        visible
        onClose={jest.fn()}
        token="tok"
        forcedTarget={{ type: 'offering', id: 'off-1', week_id: 'w1', title: 'Friday group · Week 1' }}
      />
    </ThemeProvider>
  </QueryClientProvider>
);

it('names the class, finds a student by member id, and keeps the results when the screen refreshes', async () => {
  jest.mocked(listAllStudents).mockResolvedValue([
    { id: 's1', full_name: 'Abel Test', member_id: 'GG-2017-0015', batch_year: 2017 },
    { id: 's2', full_name: 'Abel Test', member_id: 'GG-2019-0003', batch_year: 2019 },
  ] as any);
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
  expect(listAllStudents).toHaveBeenCalledTimes(1);
});
