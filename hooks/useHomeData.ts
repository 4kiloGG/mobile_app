import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/contexts/AuthContext';
import { useAnnouncements } from '@/hooks/useContentLists';
import type { MyAttendanceResponse, RunAttendance } from '@/schemas/attendance';
import { getMyAttendance } from '@/services/attendance';
import { contentKeys } from '@/services/cache/keys-content';
import { listUpcomingEvents } from '@/services/events/events';
import { getMyProfile } from '@/services/profile';

export interface AttendanceSummary {
  present: number;
  held: number;
  percent: number;
  runs: RunAttendance[];
}

/** Attendance in the courses running now: open, or closed to new registrations. Null until a first week has been held. */
function summarize({ runs }: MyAttendanceResponse): AttendanceSummary | null {
  const current = runs.filter(run => run.status !== 'completed' && run.week_count > 0);
  const held = current.reduce((sum, run) => sum + run.week_count, 0);
  if (held === 0) return null;
  const present = current.reduce((sum, run) => sum + run.present_count, 0);
  return { present, held, percent: Math.round((present / held) * 100), runs: current };
}

/** Each section of the home screen loads and fails on its own. */
export function useHomeData() {
  const { token } = useAuth();
  const enabled = Boolean(token);
  const [refreshing, setRefreshing] = useState(false);

  const announcements = useAnnouncements();
  const events = useQuery({
    queryKey: contentKeys.home.events(),
    queryFn: async () => (await listUpcomingEvents({ days: 30, limit: 10 }, token!)).items,
    enabled,
  });
  const attendance = useQuery({
    queryKey: contentKeys.home.attendance(),
    queryFn: () => getMyAttendance(token!),
    select: summarize,
    enabled,
  });
  const profile = useQuery({
    queryKey: contentKeys.home.profile(),
    queryFn: () => getMyProfile(token!),
    enabled,
  });

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      announcements.refresh(),
      events.refetch(),
      ...(enabled ? [attendance.refetch(), profile.refetch()] : []),
    ]);
    setRefreshing(false);
  };

  return { announcements, events, attendance, firstName: profile.data?.profile.first_name ?? null, refreshing, refresh };
}
