export interface AttendanceErrorMessage {
  title: string;
  message: string;
}

const REGISTRATION_CODES = ['course_qr_is_for_registration', 'use_course_run_registration_qr'] as const;

const MESSAGES: Record<string, AttendanceErrorMessage> = {
  event_qr_not_live: { title: 'Check-in Closed', message: "Check-in isn't open." },
  qr_expired: { title: 'QR Code Expired', message: 'This QR code has expired. Please scan the latest code.' },
  attendance_window_closed: { title: 'Window Closed', message: 'The attendance window for this class is closed.' },
  not_registered: { title: 'Not Registered', message: 'You are not registered in this course run.' },
  run_completed: { title: 'Course Completed', message: 'This course run is already completed.' },
  no_course_week: { title: 'No Week Published', message: 'No course week is published for this meeting yet.' },
  week_not_published: {
    title: 'Week Not Published',
    message: "This week's lesson isn't published yet. Ask your course manager.",
  },
  course_qr_is_for_registration: {
    title: 'Course Registration Code',
    message: 'This code is for registering in a course, not for attendance.',
  },
  use_course_run_registration_qr: {
    title: 'Course Registration Code',
    message: 'This code is for registering in a course, not for attendance.',
  },
  invalid_qr_payload: { title: 'Invalid QR Code', message: 'This QR code is not valid for attendance tracking.' },
  student_profile_not_found: {
    title: 'Profile Error',
    message: 'Student profile not found. Please complete your profile first.',
  },
  duplicate: { title: 'Already Marked', message: 'Your attendance has already been recorded for this session.' },
  duplicate_attendance: { title: 'Already Marked', message: 'Your attendance has already been recorded for this session.' },
  already_marked: { title: 'Already Marked', message: 'Your attendance has already been recorded for this session.' },
  not_found: { title: 'Not Found', message: 'The course or event associated with this QR code was not found.' },
};

// Longer, more specific codes first so a short code can't hide inside a longer one.
const FALLBACK_ORDER = [
  'use_course_run_registration_qr',
  'course_qr_is_for_registration',
  'event_qr_not_live',
  'attendance_window_closed',
  'week_not_published',
  'no_course_week',
  'student_profile_not_found',
  'invalid_qr_payload',
  'attendance_not_found',
  'qr_expired',
  'not_registered',
  'run_completed',
  'duplicate_attendance',
  'already_marked',
  'duplicate',
] as const;

function rawMessage(error: any): string {
  return String(error?.meta?.rawMessage ?? error?.message ?? '').trim().toLowerCase();
}

function errorCode(error: any): string {
  return String(error?.code ?? '').trim().toLowerCase();
}

/** The student scanned a code for registering in a course at attendance. */
export function isRegistrationCodeError(error: any): boolean {
  const code = errorCode(error);
  if ((REGISTRATION_CODES as readonly string[]).includes(code)) return true;
  const raw = rawMessage(error);
  return REGISTRATION_CODES.some(candidate => raw.includes(candidate));
}

export function formatAttendanceError(error: any): AttendanceErrorMessage {
  const code = errorCode(error);

  // The API error code is authoritative when it is one we know.
  if (code && MESSAGES[code]) return MESSAGES[code];

  // Some endpoints/older envelopes only send the code as the message text.
  const raw = rawMessage(error);
  for (const candidate of FALLBACK_ORDER) {
    if (raw.includes(candidate)) {
      if (candidate === 'attendance_not_found') {
        return { title: 'Not Found', message: 'This attendance record no longer exists.' };
      }
      return MESSAGES[candidate];
    }
  }
  if (raw.includes('not_found')) {
    return { title: 'Not Found', message: 'The course or event associated with this QR code was not found.' };
  }

  return { title: 'Error', message: error?.message || 'Failed to mark attendance' };
}
