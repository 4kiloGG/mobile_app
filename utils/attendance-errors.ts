/** The student scanned a code for registering in a course at attendance. */
export function isRegistrationCodeError(error: any): boolean {
  const code = String(error?.code ?? '');
  const raw = String(error?.meta?.rawMessage ?? error?.message ?? '');
  const hay = `${code} ${raw}`;
  return hay.includes('course_qr_is_for_registration') || hay.includes('use_course_run_registration_qr');
}

export function formatAttendanceError(error: any): { title: string; message: string } {
  const code = String(error?.code ?? '').toLowerCase();
  const raw = String(error?.meta?.rawMessage ?? error?.message ?? '').toLowerCase();
  const hay = `${code} ${raw}`;

  if (hay.includes('event_qr_not_live')) {
    return { title: 'Check-in Closed', message: "Check-in isn't open." };
  }
  if (hay.includes('qr_expired')) {
    return { title: 'QR Code Expired', message: 'This QR code has expired. Please scan the latest code.' };
  }
  if (hay.includes('attendance_window_closed')) {
    return { title: 'Window Closed', message: 'The attendance window for this class is closed.' };
  }
  if (hay.includes('not_registered')) {
    return { title: 'Not Registered', message: 'You are not registered in this course run.' };
  }
  if (hay.includes('run_completed')) {
    return { title: 'Course Completed', message: 'This course run is already completed.' };
  }
  if (hay.includes('no_course_week')) {
    return { title: 'No Week Published', message: 'No course week is published for this meeting yet.' };
  }
  if (isRegistrationCodeError(error)) {
    return { title: 'Course Registration Code', message: 'This code is for registering in a course, not for attendance.' };
  }
  if (hay.includes('invalid_qr_payload')) {
    return { title: 'Invalid QR Code', message: 'This QR code is not valid for attendance tracking.' };
  }
  if (hay.includes('student_profile_not_found')) {
    return { title: 'Profile Error', message: 'Student profile not found. Please complete your profile first.' };
  }
  if (hay.includes('not_found')) {
    return { title: 'Not Found', message: 'The course or event associated with this QR code was not found.' };
  }
  if (hay.includes('duplicate')) {
    return { title: 'Already Marked', message: 'Your attendance has already been recorded for this session.' };
  }
  return { title: 'Error', message: error?.message || 'Failed to mark attendance' };
}
