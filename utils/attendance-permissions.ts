const COURSE_STAFF = new Set(['admin', 'qr-moderator', 'course_manager']);
const EVENT_STAFF = new Set(['admin', 'qr-moderator']);

/** Course managers can undo course-week records, but only event staff can undo event records. */
export function canUndoAttendance(
  record: { event_id?: string | null },
  role?: string | null
): boolean {
  if (!role) return false;
  if (record.event_id) return EVENT_STAFF.has(role);
  return COURSE_STAFF.has(role);
}

/** Roles allowed to see an event's attendee list. */
export function isEventStaff(role?: string | null): boolean {
  return Boolean(role && EVENT_STAFF.has(role));
}
