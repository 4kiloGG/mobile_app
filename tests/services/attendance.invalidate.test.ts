import { QueryObserver } from '@tanstack/react-query';
import { waitFor } from '@testing-library/react-native';

import { attendanceKeys } from '@/services/cache/keys-attendance';
import { eventKeys } from '@/services/cache/keys-events';
import { contentKeys } from '@/services/cache/keys-content';
import { getQueryClient } from '@/services/cache/queryClient';

jest.mock('../../services/api/client', () => ({
  apiPost: jest.fn(),
  apiGet: jest.fn(),
  apiDelete: jest.fn(),
}));

const mockInvalidateOfferingSchedule = jest.fn();
const mockInvalidateAttendanceWindow = jest.fn();

jest.mock('../../services/courses', () => ({
  invalidateOfferingSchedule: mockInvalidateOfferingSchedule,
  invalidateAttendanceWindow: mockInvalidateAttendanceWindow,
}));

const { apiPost, apiDelete } = jest.requireMock('../../services/api/client') as {
  apiPost: jest.Mock;
  apiDelete: jest.Mock;
};

const attendanceModule = jest.requireActual<typeof import('../../services/attendance')>(
  '../../services/attendance'
);

const { markAttendanceQR, markAttendanceManual, deleteAttendance } = attendanceModule;

function expectAttendanceQueriesInvalidated() {
  const client = getQueryClient();
  const expectedKeys = [
    attendanceKeys.meAll(),
    attendanceKeys.lists(),
    contentKeys.home.attendance(),
    eventKeys.all,
    contentKeys.home.events(),
  ];
  for (const queryKey of expectedKeys) {
    expect(client.invalidateQueries).toHaveBeenCalledWith({ queryKey });
  }
}

describe('services/attendance cache invalidation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('invalidates caches after markAttendanceQR', async () => {
    const timestamp = new Date().toISOString();
    const rawResponse = {
      id: 'att-1',
      student_id: 'student-1',
      course_id: null,
      course_offering_id: 'off-123',
      event_id: null,
      timestamp,
      method: 'qr' as const,
      recorded_by: 'mod-1',
    };

    apiPost.mockResolvedValue(rawResponse);

    const result = await markAttendanceQR('token', 'qr-code');

    expect(apiPost).toHaveBeenCalledWith('/attendance/qr', expect.any(Object), 'token');
    expect(mockInvalidateOfferingSchedule).toHaveBeenCalledWith('off-123');
    expect(mockInvalidateAttendanceWindow).toHaveBeenCalledWith('off-123');
    const expectedResponse = { ...rawResponse, timestamp: new Date(timestamp) };
    expect(result).toEqual(expectedResponse);
  });

  it('invalidates caches once per offering for manual attendance outcomes', async () => {
    const payload = {
      course_offering_id: 'off-456',
      week_id: 'wk-1',
      student_ids: ['student-1', 'student-2'],
    };

    const timestampManual = new Date().toISOString();
    const rawResponses = [
      {
        student_id: 'student-1',
        outcome: 'marked' as const,
        record: {
          id: 'att-1',
          student_id: 'student-1',
          course_id: null,
          course_offering_id: 'off-456',
          event_id: null,
          timestamp: timestampManual,
          method: 'manual' as const,
          recorded_by: 'mod-1',
        },
      },
      {
        student_id: 'student-2',
        outcome: 'already_marked' as const,
        record: {
          id: 'att-2',
          student_id: 'student-2',
          course_id: null,
          course_offering_id: 'off-456',
          event_id: null,
          timestamp: timestampManual,
          method: 'manual' as const,
          recorded_by: 'mod-1',
        },
      },
    ];

    apiPost.mockResolvedValue(rawResponses);

    const result = await markAttendanceManual('token', payload);

    expect(apiPost).toHaveBeenCalledWith('/attendance/manual', payload, 'token');
    expect(mockInvalidateOfferingSchedule).toHaveBeenCalledTimes(1);
    expect(mockInvalidateOfferingSchedule).toHaveBeenCalledWith('off-456');
    expect(mockInvalidateAttendanceWindow).toHaveBeenCalledTimes(1);
    const expectedResponses = rawResponses.map(item => ({
      ...item,
      record: { ...item.record, timestamp: new Date(item.record.timestamp) },
    }));
    expect(result).toEqual(expectedResponses);
  });

  it('falls back to payload offering id when response omits record offering id', async () => {
    const payload = {
      course_offering_id: 'off-789',
      week_id: 'wk-2',
      student_ids: ['student-3'],
    };

    const responses = [
      {
        student_id: 'student-3',
        outcome: 'not_registered' as const,
        record: null,
      },
    ];

    apiPost.mockResolvedValue(responses);

    await markAttendanceManual('token', payload);

    expect(mockInvalidateOfferingSchedule).toHaveBeenCalledWith('off-789');
    expect(mockInvalidateAttendanceWindow).toHaveBeenCalledWith('off-789');
  });

  it('invalidates the student history and staff lists after a scan', async () => {
    jest.spyOn(getQueryClient(), 'invalidateQueries');
    apiPost.mockResolvedValue({
      id: 'att-1',
      student_id: 'student-1',
      course_offering_id: null,
      event_id: null,
      timestamp: new Date().toISOString(),
      method: 'qr',
    });

    await markAttendanceQR('token', 'qr-code');

    expectAttendanceQueriesInvalidated();
  });

  it('invalidates the student history and staff lists after a manual mark', async () => {
    jest.spyOn(getQueryClient(), 'invalidateQueries');
    apiPost.mockResolvedValue([
      { student_id: 's1', outcome: 'marked', record: null },
    ]);

    await markAttendanceManual('token', {
      event_id: 'event-1',
      student_ids: ['s1'],
    });

    expectAttendanceQueriesInvalidated();
  });

  it('refetches an active student history query after a scan', async () => {
    const client = getQueryClient();
    client.clear();
    const queryFn = jest.fn().mockResolvedValue({ runs: [], events: [] });
    const options = client.defaultQueryOptions({ queryKey: attendanceKeys.me('run-1'), queryFn });
    await client.fetchQuery(options);
    const close = new QueryObserver(client, options).subscribe(() => undefined);

    apiPost.mockResolvedValue({
      id: 'att-1',
      student_id: 'student-1',
      course_offering_id: null,
      event_id: null,
      timestamp: new Date().toISOString(),
      method: 'qr',
    });

    await markAttendanceQR('token', 'qr-code');

    await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
    close();
    client.clear();
  });

  it('undoes an attendance record with DELETE and refreshes the lists (204)', async () => {
    jest.spyOn(getQueryClient(), 'invalidateQueries');
    apiDelete.mockResolvedValue(undefined);

    const removed = await deleteAttendance('att-1', 'token');

    expect(apiDelete).toHaveBeenCalledWith('/attendance/att-1', 'token');
    expect(removed).toBe(true);
    expectAttendanceQueriesInvalidated();
  });

  it('treats an already removed record (404) as done and still refreshes the lists', async () => {
    jest.spyOn(getQueryClient(), 'invalidateQueries');
    apiDelete.mockRejectedValue({ status: 404, code: 'not_found', message: 'attendance_not_found' });

    const removed = await deleteAttendance('att-1', 'token');

    expect(removed).toBe(false);
    expectAttendanceQueriesInvalidated();
  });

  it('refetches active event attendee queries after an undo', async () => {
    const client = getQueryClient();
    client.clear();
    const queryFn = jest.fn().mockResolvedValue([]);
    const options = client.defaultQueryOptions({ queryKey: eventKeys.attendees('event-1'), queryFn });
    await client.fetchQuery(options);
    const close = new QueryObserver(client, options).subscribe(() => undefined);
    apiDelete.mockResolvedValue(undefined);

    await deleteAttendance('att-event', 'token');

    await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
    close();
    client.clear();
  });

  it('keeps other undo failures as errors and does not refresh', async () => {
    const invalidateSpy = jest.spyOn(getQueryClient(), 'invalidateQueries');
    apiDelete.mockRejectedValue({ status: 500, code: 'API_ERROR', message: 'Server is down.' });

    await expect(deleteAttendance('att-1', 'token')).rejects.toMatchObject({ status: 500 });
    expect(invalidateSpy).not.toHaveBeenCalled();
  });
});
