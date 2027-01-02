import type { StatusBadgeTone } from '@/components/primitives/StatusBadge';
import type { AccountChange, AccountRole } from '@/schemas/admin-account';

export const ROLE_INFO: Record<AccountRole, { label: string; description: string }> = {
  student: { label: 'Student', description: 'Every member. The default.' },
  'qr-moderator': { label: 'QR moderator', description: 'Takes attendance at classes and events.' },
  course_manager: { label: 'Course manager', description: 'Runs courses: runs, offerings, weeks, quizzes, class attendance.' },
  admin: { label: 'Admin', description: 'Sees and changes everything, including other accounts.' },
};

const STATUS_INFO: Record<string, { label: string; tone: StatusBadgeTone }> = {
  active: { label: 'Active', tone: 'success' },
  pending: { label: 'Pending', tone: 'warning' },
  rejected: { label: 'Rejected', tone: 'danger' },
  disabled: { label: 'Disabled', tone: 'danger' },
  graduated: { label: 'Graduated', tone: 'info' },
};

export const roleLabel = (role?: string | null): string => ROLE_INFO[role as AccountRole]?.label ?? role ?? 'No role';

export const statusInfo = (status?: string | null): { label: string; tone: StatusBadgeTone } =>
  STATUS_INFO[status ?? ''] ?? { label: status || 'Unknown', tone: 'neutral' };

/** One line for the log, such as "Student → Admin" or "Account disabled". */
export function describeAccountChange(change: AccountChange): string {
  if (change.from_role !== change.to_role) return `${roleLabel(change.from_role)} → ${roleLabel(change.to_role)}`;
  return change.to_status === 'disabled' ? 'Account disabled' : 'Account enabled';
}
