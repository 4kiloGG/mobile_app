import {
  generateEventQR,
  generateOfferingQR,
  getMyAttendance,
  markAttendanceManual,
} from '@/services/attendance';
import { formatAttendanceError } from '@/utils/attendance-errors';
import { apiGet, apiPost } from '@/services/api/client';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
}));

jest.mock('@/services/courses', () => ({
  invalidateAttendanceWindow: jest.fn(),
  invalidateOfferingSchedule: jest.fn(),
}));

const mockedGet = apiGet as jest.Mock;
const mockedPost = apiPost as jest.Mock;

describe('attendance service', () => {
  beforeEach(() => {
    mockedGet.mockReset();
    mockedPost.mockReset();
  });

  it('calls GET /attendance/me?run_id=... and parses response', async () => {
    mockedGet.mockResolvedValueOnce({
      runs: [
        {
          run_id: 'run-1',
          course_id: 'course-1',
          course_title: 'Bible Basics',
          ec_year: 2019,
          batch_year: 2016,
          status: 'open',
          weeks: [
            {
              week_number: 1,
              title: 'Intro',
              present: true,
              timestamp: '2026-12-20T09:00:00Z',
              method: 'qr',
              course_offering_id: 'off-1',
            },
          ],
          week_count: 1,
          present_count: 1,
        },
      ],
      events: [],
    });

    const data = await getMyAttendance('tok', 'run-1');
    expect(mockedGet).toHaveBeenCalledWith('/attendance/me?run_id=run-1', 'tok');
    expect(data.runs[0].present_count).toBe(1);
    expect(data.runs[0].weeks[0].present).toBe(true);
  });

  it('sends manual offering mark without moderator_id and parses all 4 outcomes', async () => {
    mockedPost.mockResolvedValueOnce([
      {
        student_id: 's1',
        outcome: 'marked',
        record: {
          id: 'r1',
          student_id: 's1',
          course_offering_id: 'off-1',
          week_id: 'wk-1',
          run_id: 'run-1',
          week_number: 1,
          timestamp: '2026-12-20T09:00:00Z',
          method: 'manual',
          recorded_by: 'admin-1',
        },
      },
      { student_id: 's2', outcome: 'already_marked', record: null },
      { student_id: 's3', outcome: 'not_registered', record: null },
      { student_id: 's4', outcome: 'student_not_found', record: null },
    ]);

    const results = await markAttendanceManual('tok', {
      course_offering_id: 'off-1',
      week_id: 'wk-1',
      student_ids: ['s1', 's2', 's3', 's4'],
    });

    const [path, body, token] = mockedPost.mock.calls[0];
    expect(path).toBe('/attendance/manual');
    expect(token).toBe('tok');
    expect(body).toEqual({
      course_offering_id: 'off-1',
      week_id: 'wk-1',
      student_ids: ['s1', 's2', 's3', 's4'],
    });
    expect(body).not.toHaveProperty('moderator_id');
    expect(results.map(r => r.outcome)).toEqual([
      'marked',
      'already_marked',
      'not_registered',
      'student_not_found',
    ]);
  });

  it('parses expires_at on offering and event QR responses', async () => {
    const expires = '2026-12-23T20:00:20Z';
    mockedGet.mockResolvedValueOnce({
      qr_code: 'base64img',
      payload: 'sig-offering',
      target_type: 'offering',
      target_id: 'off-1',
      expires_at: expires,
    });
    const offQr = await generateOfferingQR('off-1', 'tok');
    expect(offQr.expires_at).toBe(expires);
    expect(offQr.target_type).toBe('offering');

    mockedGet.mockResolvedValueOnce({
      qr_code: 'base64ev',
      payload: 'sig-event',
      target_type: 'event',
      target_id: 'ev-1',
      expires_at: expires,
    });
    const evQr = await generateEventQR('ev-1', 'tok');
    expect(evQr.expires_at).toBe(expires);
    expect(evQr.target_type).toBe('event');
  });

  it('formats event_qr_not_live as check-in closed copy', () => {
    expect(formatAttendanceError({ code: 'event_qr_not_live', message: 'event_qr_not_live' })).toEqual({
      title: 'Check-in Closed',
      message: "Check-in isn't open.",
    });
  });
});
