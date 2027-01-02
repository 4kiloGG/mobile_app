import type { LeaveRequest } from '@/schemas/leave';

const WARNINGS: Record<string, string> = {
  family_left_without_father: 'The family will have no father.',
  family_left_without_mother: 'The family will have no mother.',
};

/** A warning code from the server, in words. */
export const familyWarning = (code: string): string => WARNINGS[code] ?? code.replace(/_/g, ' ');

export type Answer = 'approved' | 'declined' | 'pending';

/** What a family leader answered. Saying no and not having answered are different things. */
export function leaderAnswer(request: LeaveRequest, leader: 'father' | 'mother'): Answer {
  if (request[`${leader}_approved`]) return 'approved';
  return request[`${leader}_answered_at`] ? 'declined' : 'pending';
}

export const answerTone = (answer: Answer): 'success' | 'warning' | 'neutral' =>
  answer === 'approved' ? 'success' : answer === 'declined' ? 'warning' : 'neutral';
