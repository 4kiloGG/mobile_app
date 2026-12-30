import React from 'react';
import { renderHook, waitFor } from '@testing-library/react-native';
import { useAdminStats } from '@/hooks/useAdminStats';
import { useAuth } from '@/contexts/AuthContext';
import { getAdminStats } from '@/services/admin';
import { queryWrapper } from '../helpers/query';

jest.mock('@/contexts/AuthContext');
jest.mock('@/services/admin');

const mockUseAuth = jest.mocked(useAuth);
const mockGetAdminStats = jest.mocked(getAdminStats);

describe('useAdminStats', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockGetAdminStats.mockReset();
  });

  it('loads and validates dashboard stats for the signed-in admin', async () => {
    mockUseAuth.mockReturnValue({ token: 'admin-token' } as ReturnType<typeof useAuth>);
    mockGetAdminStats.mockResolvedValue({
      pending_approvals: 3,
      draft_blog_posts: 2,
      events_next_7_days: 1,
      active_students: 25,
      family_leave_requests_waiting: 4,
    });

    const { result } = renderHook(() => useAdminStats(), queryWrapper());

    await waitFor(() => expect(result.current.data?.active_students).toBe(25));
    expect(mockGetAdminStats).toHaveBeenCalledWith('admin-token');
    expect(result.current.data?.family_leave_requests_waiting).toBe(4);
  });

  it('surfaces error state when GET /admin/stats fails', async () => {
    mockUseAuth.mockReturnValue({ token: 'admin-token' } as ReturnType<typeof useAuth>);
    mockGetAdminStats.mockRejectedValue({ code: '500', message: 'Stats unavailable', status: 500 });

    const { result } = renderHook(() => useAdminStats(), queryWrapper());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as any)?.message).toBe('Stats unavailable');
  });
});
