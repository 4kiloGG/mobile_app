import type { CreateOfferingPayload, UpdateOfferingPayload, CourseOfferingDetail } from '../../schemas/courses';

jest.mock('../../services/courses/offerings', () => ({
  createOffering: jest.fn(),
  updateOffering: jest.fn(),
}));

jest.mock('../../services/courses/mutations', () => ({
  invalidateOfferingBundle: jest.fn(),
}));

const coursesModule = jest.requireActual<typeof import('../../services/courses')>('../../services/courses');
const { createCourseOffering, updateCourseOffering } = coursesModule;
const { createOffering, updateOffering } = jest.requireMock('../../services/courses/offerings') as {
  createOffering: jest.Mock;
  updateOffering: jest.Mock;
};
const { invalidateOfferingBundle } = jest.requireMock('../../services/courses/mutations') as {
  invalidateOfferingBundle: jest.Mock;
};

describe('services/courses offering mutations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('invalidates offering bundle after createCourseOffering', async () => {
    const payload: CreateOfferingPayload = {
      course_id: 'course-1',
      meeting_day: 'monday',
      meeting_time: '08:00',
      timezone: 'UTC',
      attendance_window_minutes: 15,
      release_offset_minutes: 10,
      label: 'Morning Cohort',
      cohort: '2025-A',
    };

    const offering: CourseOfferingDetail = {
      id: 'off-123',
      course_id: payload.course_id,
      label: payload.label,
      cohort: payload.cohort,
      meeting_day: payload.meeting_day,
      meeting_time: payload.meeting_time,
      timezone: payload.timezone,
      attendance_window_minutes: payload.attendance_window_minutes,
      release_offset_minutes: payload.release_offset_minutes,
      created_at: new Date(),
      updated_at: new Date(),
      upcoming_week_number: null,
      total_weeks: 0,
    };

    createOffering.mockResolvedValue({ offering });

    const result = await createCourseOffering('token', payload);

    expect(createOffering).toHaveBeenCalledWith(payload, 'token');
    expect(invalidateOfferingBundle).toHaveBeenCalledWith('off-123');
    expect(result).toEqual(offering);
  });

  it('invalidates offering bundle after updateCourseOffering', async () => {
    const payload: UpdateOfferingPayload = {
      meeting_time: '09:30',
      timezone: 'Africa/Addis_Ababa',
    };

    const offering: CourseOfferingDetail = {
      id: 'off-456',
      course_id: 'course-2',
      label: 'Evening',
      cohort: '2025-B',
      meeting_day: 'tuesday',
      meeting_time: payload.meeting_time ?? '09:30',
      timezone: payload.timezone ?? 'UTC',
      attendance_window_minutes: 20,
      release_offset_minutes: 5,
      created_at: new Date(),
      updated_at: new Date(),
      upcoming_week_number: 3,
      total_weeks: 12,
    };

    updateOffering.mockResolvedValue({ offering });

    const result = await updateCourseOffering('token', 'off-456', payload);

    expect(updateOffering).toHaveBeenCalledWith('off-456', payload, 'token');
    expect(invalidateOfferingBundle).toHaveBeenCalledWith('off-456');
    expect(result).toEqual(offering);
  });

  it('does not invalidate when offering response lacks identifier', async () => {
    const payload: CreateOfferingPayload = {
      course_id: 'course-1',
      meeting_day: 'wednesday',
      meeting_time: '10:00',
      timezone: 'UTC',
      attendance_window_minutes: 15,
      release_offset_minutes: 5,
    };

    createOffering.mockResolvedValue({ offering: null });

    await expect(createCourseOffering('token', payload)).resolves.toBeNull();
    expect(invalidateOfferingBundle).not.toHaveBeenCalled();
  });
});
