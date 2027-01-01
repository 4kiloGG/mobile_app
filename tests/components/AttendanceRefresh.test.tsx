import React from 'react';
import { Alert } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import AttendanceWindowCard from '@/app/(main)/hub/courses/components/AttendanceWindowCard';
import AttendanceRecordList from '@/components/composite/attendance/AttendanceRecordList';
import { deleteAttendance, getMyAttendance, listAttendancePage, markAttendanceQR } from '@/services/attendance';
import { queryWrapper } from '../helpers/query';

const mockAuthState: { token: string; user: { role: string } } = {
  token: 'token',
  user: { role: 'admin' },
};

let mockScanned = 'qr-payload';

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuthState,
}));

jest.mock('@/contexts/ThemeContext', () => ({
  useThemeTokens: () => ({
    mode: 'light',
    colors: new Proxy({}, { get: () => '#111111' }),
  }),
}));

jest.mock('@/components/primitives/Card', () => ({ children }: { children: React.ReactNode }) => children);

jest.mock('@/components/primitives/Toast', () => ({ useToast: () => ({ show: jest.fn() }) }));

jest.mock('@/components/QRScanner', () => {
  const { Pressable, Text } = require('react-native');
  return function MockScanner({ onScan }: { onScan: (text: string) => void }) {
    return (
      <Pressable onPress={() => onScan(mockScanned)}>
        <Text>camera</Text>
      </Pressable>
    );
  };
});

jest.mock('@/services/attendance');

const attendance = (present: boolean) => ({
  id: 'att-1',
  student_id: 'student-1',
  course_offering_id: 'off-1',
  event_id: null,
  timestamp: new Date('2026-12-20T10:00:00Z'),
  method: 'qr' as const,
  recorded_by: 'mod-1',
});

describe('attendance refresh after a scan', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockAuthState.token = 'token';
    mockScanned = 'qr-payload';
  });

  it('refetches the student history after scanning a code', async () => {
    jest.mocked(markAttendanceQR).mockResolvedValue(attendance(true));
    jest.mocked(getMyAttendance)
      .mockResolvedValueOnce({
        runs: [{
          run_id: 'run-1',
          course_id: 'course-1',
          course_title: 'Bible',
          ec_year: 2019,
          status: 'active',
          weeks: [{ week_number: 1, present: false }],
          week_count: 1,
          present_count: 0,
        }],
        events: [],
      })
      .mockResolvedValueOnce({
        runs: [{
          run_id: 'run-1',
          course_id: 'course-1',
          course_title: 'Bible',
          ec_year: 2019,
          status: 'active',
          weeks: [{ week_number: 1, present: true }],
          week_count: 1,
          present_count: 1,
        }],
        events: [],
      });

    const view = render(
      <AttendanceWindowCard
        status={{ window_open: true, window_state: 'open', week: { week: { id: 'wk-1', week_number: 1 } } } as any}
        summary={null}
        range={null}
        offeringId="off-1"
        weekId="wk-1"
        runId="run-1"
        weekNumber={1}
      />,
      queryWrapper()
    );

    await view.findByText('Your status this week: Not marked yet');
    expect(getMyAttendance).toHaveBeenCalledWith('token', 'run-1');

    fireEvent.press(view.getByText('Scan to mark attendance'));
    await act(async () => {
      fireEvent.press(view.getByText('camera'));
    });

    expect(markAttendanceQR).toHaveBeenCalledWith('token', 'qr-payload');
    await view.findByText('Your status this week: Present');
    expect(getMyAttendance).toHaveBeenCalledTimes(2);
  });
});

describe('staff attendance list undo', () => {
  let alertSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.resetAllMocks();
    mockAuthState.token = 'token';
    mockAuthState.user.role = 'admin';
    alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((_title, _message, buttons) => {
      const undo = buttons?.find(button => button.text === 'Undo');
      undo?.onPress?.();
    });
  });

  afterEach(() => {
    alertSpy.mockRestore();
  });

  it('deletes the record and refreshes the list', async () => {
    jest.mocked(listAttendancePage)
      .mockResolvedValueOnce({ records: [attendance(true)], next_cursor: null })
      .mockResolvedValueOnce({ records: [], next_cursor: null });
    jest.mocked(deleteAttendance).mockResolvedValue(true);

    const view = render(
      <AttendanceRecordList params={{ course_offering_id: 'off-1', week_id: 'wk-1' }} />,
      queryWrapper()
    );

    await view.findByText('student-1');
    expect(listAttendancePage).toHaveBeenCalledWith('token', expect.objectContaining({
      course_offering_id: 'off-1',
      week_id: 'wk-1',
    }));

    await act(async () => {
      fireEvent.press(view.getByText('Undo'));
    });

    expect(deleteAttendance).toHaveBeenCalledWith('att-1', 'token');
    await view.findByText('No attendance recorded yet.');
    expect(listAttendancePage).toHaveBeenCalledTimes(2);
  });

  it('does not offer undo on an event record to a course manager', async () => {
    mockAuthState.user.role = 'course_manager';
    const eventRecord = { ...attendance(true), id: 'att-event', event_id: 'event-1' };
    jest.mocked(listAttendancePage).mockResolvedValue({ records: [eventRecord], next_cursor: null });

    const view = render(
      <AttendanceRecordList params={{ event_id: 'event-1' }} />,
      queryWrapper()
    );

    await view.findByText('student-1');
    expect(view.queryByText('Undo')).toBeNull();
  });

  it('offers undo on an event record to event staff', async () => {
    mockAuthState.user.role = 'qr-moderator';
    const eventRecord = { ...attendance(true), id: 'att-event', event_id: 'event-1' };
    jest.mocked(listAttendancePage).mockResolvedValue({ records: [eventRecord], next_cursor: null });

    const view = render(
      <AttendanceRecordList params={{ event_id: 'event-1' }} />,
      queryWrapper()
    );

    await view.findByText('student-1');
    expect(view.getByText('Undo')).toBeTruthy();
  });
});
