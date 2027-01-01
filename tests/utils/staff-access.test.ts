import { canManageCourses, canOpenAdminSection, canShowEventQr, isStaffRole } from '@/utils/staff-access';

it('lets admins open everything', () => {
  for (const section of [undefined, 'students', 'reports', 'courses']) {
    expect(canOpenAdminSection('admin', section)).toBe(true);
  }
});

it.each(['course_manager', 'qr-moderator'])('%s opens the dashboard, courses and attendance figures only', role => {
  expect(isStaffRole(role)).toBe(true);
  for (const section of [undefined, 'index', 'courses', 'attendance-analytics']) {
    expect(canOpenAdminSection(role, section)).toBe(true);
  }
  for (const section of ['students', 'pending-users', 'reports', 'graduation']) {
    expect(canOpenAdminSection(role, section)).toBe(false);
  }
});

it.each(['student', undefined, null])('%s opens nothing', role => {
  expect(canOpenAdminSection(role, undefined)).toBe(false);
  expect(canOpenAdminSection(role, 'courses')).toBe(false);
});

it('matches the roles the backend accepts', () => {
  expect(canManageCourses('course_manager')).toBe(true);
  expect(canManageCourses('qr-moderator')).toBe(false);
  expect(canShowEventQr('qr-moderator')).toBe(true);
  expect(canShowEventQr('course_manager')).toBe(false);
});
