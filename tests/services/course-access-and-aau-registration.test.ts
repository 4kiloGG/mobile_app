import { apiPost } from '@/services/api/client';
import { STUDENT_EMAIL_ERROR, isStudentEmail, registrationSchema } from '@/schemas/registration';
import { registerStudent } from '@/services/registration';
import { formatCourseContentError, NOT_REGISTERED_MESSAGE } from '@/utils/course-errors';

jest.mock('@/services/api/client', () => ({
  apiPost: jest.fn(),
}));

describe('AAU email registration validation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it.each(['abebe.ugr-1326-16@aau.edu.et', 'ABEBE.UGR-1326-16@AAU.EDU.ET', '  abebe.k.ugr-25364-14@aau.edu.et  '])(
    'accepts an AAU student email: %s',
    (email) => {
      expect(isStudentEmail(email)).toBe(true);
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

  it.each([
    'student@gmail.com',
    'student@aau.edu.et',
    'abebe.ugr-1326-16@aait.aau.edu.et',
    'abebe.ugr-1326-16+second@aau.edu.et',
    'abebe.ugr-1326@aau.edu.et',
    'abebe.ugr-1326-16@fakeaau.edu.et',
    'abebe.ugr-1326-16@aau.edu.et.evil.com',
  ])(
    'rejects any other email: %s',
    async (email) => {
      expect(isStudentEmail(email)).toBe(false);
      const parsed = registrationSchema.safeParse({
        first_name: 'Abebe',
        last_name: 'Kebede',
        email,
        password: 'password123',
      });
      expect(parsed.success).toBe(false);

      await expect(
        registerStudent({ first_name: 'Abebe', last_name: 'Kebede', email, password: 'password123' })
      ).rejects.toThrow(STUDENT_EMAIL_ERROR);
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
      email: '  Abebe.UGR-1326-16@AAU.EDU.ET ',
      password: 'password123',
    });
    expect(res.status).toBe('pending');
    expect(apiPost).toHaveBeenCalledWith('/registration/student', {
      first_name: 'Abebe',
      last_name: 'Kebede',
      email: 'abebe.ugr-1326-16@aau.edu.et',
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
