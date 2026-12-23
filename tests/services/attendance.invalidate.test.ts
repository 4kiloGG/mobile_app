jest.mock('../../services/api/client', () => ({
  apiPost: jest.fn(),
  apiGet: jest.fn(),
}));

const mockInvalidateOfferingSchedule = jest.fn();
const mockInvalidateAttendanceWindow = jest.fn();

jest.mock('../../services/courses', () => ({
  invalidateOfferingSchedule: mockInvalidateOfferingSchedule,
  invalidateAttendanceWindow: mockInvalidateAttendanceWindow,
}));

const { apiPost } = jest.requireMock('../../services/api/client') as {
  apiPost: jest.Mock;
};

const attendanceModule = jest.requireActual<typeof import('../../services/attendance')>(
  '../../services/attendance',
);

const { markAttendanceQR, markAttendanceManual } = attendanceModule;

describe('services/attendance cache invalidation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
});
