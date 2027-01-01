/** What each staff role can open. Mirrors the roles the backend accepts on these endpoints. */

const STAFF_ROLES = ['admin', 'course_manager', 'qr-moderator'];

export const isStaffRole = (role?: string | null): boolean => STAFF_ROLES.includes(role ?? '');

/** Admin-area sections open to course managers and QR moderators; everything else is admin only. */
const SHARED_ADMIN_SECTIONS = ['courses', 'attendance-analytics'];

/** `section` is the route segment after `(admin)`; undefined is the dashboard. */
export function canOpenAdminSection(role: string | null | undefined, section: string | undefined): boolean {
  if (role === 'admin') return true;
  return isStaffRole(role) && (section === undefined || section === 'index' || SHARED_ADMIN_SECTIONS.includes(section));
}

export const canManageCourses = (role?: string | null): boolean => role === 'admin' || role === 'course_manager';

export const canShowEventQr = (role?: string | null): boolean => role === 'admin' || role === 'qr-moderator';
