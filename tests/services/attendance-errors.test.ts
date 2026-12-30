import { formatAttendanceError, isRegistrationCodeError } from '@/utils/attendance-errors';
import { apiPost } from '@/services/api/client';

describe('formatAttendanceError', () => {
  it('maps week_not_published (409) to the lesson message', () => {
    expect(formatAttendanceError({ code: 'week_not_published', status: 409 })).toEqual({
      title: 'Week Not Published',
      message: "This week's lesson isn't published yet. Ask your course manager.",
    });
  });

  it('reads the code from the backend HTTP 409 envelope message', () => {
    // The API wraps HTTPException details as { error: { code: '409', message: 'week_not_published' } }.
    const normalizedByClient = { code: '409', message: 'week_not_published', status: 409 };
    expect(formatAttendanceError(normalizedByClient)).toEqual({
      title: 'Week Not Published',
      message: "This week's lesson isn't published yet. Ask your course manager.",
    });
  });

  it('maps a mocked 409 week_not_published response end to end', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 409,
      text: async () => JSON.stringify({
        error: { code: '409', message: 'week_not_published' },
        request_id: 'req-1',
      }),
    });
    const originalFetch = global.fetch;
    global.fetch = fetchMock as any;
    try {
      let caught: any;
      try {
        await apiPost('/attendance/qr', { qr_code: 'qr' }, 'tok');
      } catch (error) {
        caught = error;
      }
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/attendance/qr'),
        expect.objectContaining({ method: 'POST' })
      );
      expect(caught).toMatchObject({ status: 409, code: 'week_not_published', message: 'week_not_published' });
      expect(formatAttendanceError(caught)).toEqual({
        title: 'Week Not Published',
        message: "This week's lesson isn't published yet. Ask your course manager.",
      });
    } finally {
      global.fetch = originalFetch;
    }
  });

  it('matches the exact code first, even when the message names another error', () => {
    expect(
      formatAttendanceError({
        code: 'week_not_published',
        status: 409,
        message: 'qr_expired',
      })
    ).toEqual({
      title: 'Week Not Published',
      message: "This week's lesson isn't published yet. Ask your course manager.",
    });
  });

  it('falls back to the message text when the envelope has no known code', () => {
    expect(
      formatAttendanceError({
        code: 'API_ERROR',
        status: 409,
        message: 'week_not_published',
      })
    ).toEqual({
      title: 'Week Not Published',
      message: "This week's lesson isn't published yet. Ask your course manager.",
    });
  });

  it('maps the known error codes by code', () => {
    expect(formatAttendanceError({ code: 'event_qr_not_live', message: 'ignored text' })).toEqual({
      title: 'Check-in Closed',
      message: "Check-in isn't open.",
    });
    expect(formatAttendanceError({ code: 'qr_expired', message: 'ignored text' })).toEqual({
      title: 'QR Code Expired',
      message: 'This QR code has expired. Please scan the latest code.',
    });
    expect(formatAttendanceError({ code: 'attendance_window_closed' })).toEqual({
      title: 'Window Closed',
      message: 'The attendance window for this class is closed.',
    });
    expect(formatAttendanceError({ code: 'not_registered' })).toEqual({
      title: 'Not Registered',
      message: 'You are not registered in this course run.',
    });
    expect(formatAttendanceError({ code: 'run_completed' })).toEqual({
      title: 'Course Completed',
      message: 'This course run is already completed.',
    });
    expect(formatAttendanceError({ code: 'no_course_week' })).toEqual({
      title: 'No Week Published',
      message: 'No course week is published for this meeting yet.',
    });
    expect(formatAttendanceError({ code: 'invalid_qr_payload' })).toEqual({
      title: 'Invalid QR Code',
      message: 'This QR code is not valid for attendance tracking.',
    });
    expect(formatAttendanceError({ code: 'qr_invalid', message: 'qr_invalid', status: 400 })).toEqual({
      title: 'Invalid QR Code',
      message: 'This QR code is not valid. Ask the moderator to show a fresh code.',
    });
    expect(formatAttendanceError({ code: 'student_profile_not_found' })).toEqual({
      title: 'Profile Error',
      message: 'Student profile not found. Please complete your profile first.',
    });
  });

  it('recognises registration code errors by code or fallback text', () => {
    expect(isRegistrationCodeError({ code: 'use_course_run_registration_qr' })).toBe(true);
    expect(isRegistrationCodeError({ code: 'course_qr_is_for_registration' })).toBe(true);
    expect(isRegistrationCodeError({ code: 'API_ERROR', message: 'course_qr_is_for_registration' })).toBe(true);
    expect(isRegistrationCodeError({ code: 'qr_expired', message: 'qr_expired' })).toBe(false);
    expect(formatAttendanceError({ code: 'use_course_run_registration_qr' })).toEqual({
      title: 'Course Registration Code',
      message: 'This code is for registering in a course, not for attendance.',
    });
  });

  it('keeps the server message for an unknown error', () => {
    expect(formatAttendanceError({ code: 'SOMETHING_NEW', message: 'Try again later.' })).toEqual({
      title: 'Error',
      message: 'Try again later.',
    });
  });
});
