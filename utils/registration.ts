import { errorMessage } from '@/utils/error-message';

/** A course registration QR holds `run:<run_id>`. */
export function isRegistrationQr(text: string): boolean {
  return /^run:/i.test(text.trim());
}

const MESSAGES: Record<string, string> = {
  registration_closed: 'Registration for this course is closed.',
  wrong_batch: 'This course is for another batch.',
  invalid_registration_qr: "This QR code isn't for course registration.",
  run_not_found: 'This course is no longer available.',
  student_profile_not_found: 'Complete your profile before you register.',
};

export function registrationErrorMessage(error: unknown): string {
  const message = errorMessage(error, 'Failed to register. Please try again.');
  return MESSAGES[message] ?? message;
}
