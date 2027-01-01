import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useHomeData } from '@/hooks/useHomeData';
import { listAnnouncements } from '@/services/announcements/announcements';
import { getMyAttendance } from '@/services/attendance';
import { listUpcomingEvents } from '@/services/events/events';
import { getMyProfile } from '@/services/profile';
import { queryWrapper } from '../helpers/query';

jest.mock('@/services/announcements/announcements');
jest.mock('@/services/attendance');
jest.mock('@/services/events/events');
jest.mock('@/services/profile');
jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));

const run = (run_id: string, status: string, present: boolean[]) => ({
  run_id,
  course_id: `course-${run_id}`,
  course_title: run_id,
  ec_year: 2019,
  status,
  weeks: present.map((p, i) => ({ week_number: i + 1, present: p })),
  week_count: present.length,
  present_count: present.filter(Boolean).length,
});

describe('useHomeData', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(listAnnouncements).mockResolvedValue({ items: [{ id: 'a1', title: 'Hi', created_at: '' }] });
    jest.mocked(listUpcomingEvents).mockResolvedValue({ items: [{ id: 'e1', title: 'Retreat', starts_at: '', created_at: '' }] });
    jest.mocked(getMyProfile).mockResolvedValue({ profile: { user_id: 'u1', first_name: 'Sara' }, profile_complete: true });
    jest.mocked(getMyAttendance).mockResolvedValue({
      runs: [run('Bible', 'active', [true, true, false]), run('Old', 'completed', [false, false]), run('New', 'active', [])],
      events: [],
    } as Awaited<ReturnType<typeof getMyAttendance>>);
  });

  it('counts attendance from the courses running now', async () => {
    const { wrapper } = queryWrapper();
    const { result } = renderHook(() => useHomeData(), { wrapper });

    await waitFor(() => expect(result.current.attendance.data).toBeDefined());
    expect(result.current.attendance.data).toEqual({
      present: 2,
      held: 3,
      percent: 67,
      runs: [expect.objectContaining({ run_id: 'Bible' })],
    });
    await waitFor(() => expect(result.current.firstName).toBe('Sara'));
  });

  it('has no attendance figures before the first week is held', async () => {
    jest.mocked(getMyAttendance).mockResolvedValue({ runs: [], events: [] });
    const { wrapper } = queryWrapper();
    const { result } = renderHook(() => useHomeData(), { wrapper });

    await waitFor(() => expect(result.current.attendance.data).toBeNull());
  });

  it('one failed section leaves the others on screen, and refresh brings it back', async () => {
    jest.mocked(listUpcomingEvents).mockRejectedValueOnce({ message: 'Server is down.', status: 500 });
    const { wrapper } = queryWrapper();
    const { result } = renderHook(() => useHomeData(), { wrapper });

    await waitFor(() => expect(result.current.events.error).toBeTruthy());
    await waitFor(() => expect(result.current.announcements.items).toHaveLength(1));
    await waitFor(() => expect(result.current.attendance.data?.present).toBe(2));

    await act(async () => { await result.current.refresh(); });

    await waitFor(() => expect(result.current.events.data).toHaveLength(1));
    expect(result.current.events.error).toBeNull();
  });
});
