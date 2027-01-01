import { apiPost } from '@/services/api/client';
import { AAU_EMAIL_ERROR, isAauEmail, registrationSchema } from '@/schemas/registration';
import { registerStudent } from '@/services/registration';
import { formatCourseContentError, NOT_REGISTERED_MESSAGE } from '@/utils/course-errors';

jest.mock('@/services/api/client', () => ({
  apiPost: jest.fn(),
}));

describe('AAU email registration validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(['student@aau.edu.et', 'STUDENT@AAU.EDU.ET', 'abebe@aait.aau.edu.et', '  abebe@cns.aau.edu.et  '])(
    'accepts valid AAU email: %s',
    (email) => {
      expect(isAauEmail(email)).toBe(true);
      const parsed = registrationSchema.safeParse({
        first_name: 'Abebe',
        last_name: 'Kebede',
        email,
        password: 'password123',
      });
      expect(parsed.success).toBe(true);
      if (parsed.success) {
        expect(parsed.data.email).toBe(email.trim().toLowerCase());
      }
    }
  );

  it.each(['student@gmail.com', 'student@example.com', 'student@fakeaau.edu.et', 'student@aau.edu.et.evil.com'])(
    'rejects non-AAU email: %s',
    async (email) => {
      expect(isAauEmail(email)).toBe(false);
      const parsed = registrationSchema.safeParse({
        first_name: 'Abebe',
        last_name: 'Kebede',
        email,
        password: 'password123',
      });
      expect(parsed.success).toBe(false);

      await expect(
        registerStudent({ first_name: 'Abebe', last_name: 'Kebede', email, password: 'password123' })
      ).rejects.toThrow(AAU_EMAIL_ERROR);
      expect(apiPost).not.toHaveBeenCalled();
    }
  );

  it('forwards normalized valid AAU email to /registration/student', async () => {
    (apiPost as jest.Mock).mockResolvedValueOnce({
      id: 'u-1',
      status: 'pending',
      message: 'Pending approval',
    });

    const res = await registerStudent({
      first_name: 'Abebe',
      last_name: 'Kebede',
      email: '  Abebe@AAU.EDU.ET ',
      password: 'password123',
    });
    expect(res.status).toBe('pending');
    expect(apiPost).toHaveBeenCalledWith('/registration/student', {
      first_name: 'Abebe',
      last_name: 'Kebede',
      email: 'abebe@aau.edu.et',
      password: 'password123',
    });
  });
});

describe('formatCourseContentError', () => {
  it('maps not_registered and 403 to clear enrollment message', () => {
    expect(formatCourseContentError({ message: 'not_registered' })).toBe(NOT_REGISTERED_MESSAGE);
    expect(formatCourseContentError({ status: 403, message: 'Forbidden' })).toBe(NOT_REGISTERED_MESSAGE);
    expect(formatCourseContentError({ message: 'Network error' })).toBe('Network error');
  });
});
