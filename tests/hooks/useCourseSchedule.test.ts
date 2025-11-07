import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCourseSchedule } from '@/hooks/useCourseSchedule';
import { useAuth } from '@/contexts/AuthContext';
import { getOfferingSchedule, getCurrentSessionWindow } from '@/services/courses';

type AuthContextShape = ReturnType<typeof useAuth>;

type WrapperProps = {
  children: React.ReactNode;
};

jest.mock('@/contexts/AuthContext');
jest.mock('@/services/courses');

const mockUseAuth = jest.mocked(useAuth);
const mockGetOfferingSchedule = jest.mocked(getOfferingSchedule);
const mockGetCurrentSessionWindow = jest.mocked(getCurrentSessionWindow);

function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function buildWrapper(client: QueryClient): React.ComponentType<WrapperProps> {
  return function Wrapper({ children }: WrapperProps) {
    return React.createElement(QueryClientProvider, { client }, children);
  };
}

describe('useCourseSchedule', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockGetOfferingSchedule.mockReset();
    mockGetCurrentSessionWindow.mockReset();
    mockUseAuth.mockReturnValue({ token: 'token' } as AuthContextShape);
  });

  it('fetches schedule and window when token and offering id are provided', async () => {
    const schedule = { weeks: [{ id: 'week-1' }] } as any;
    const windowStatus = { state: 'open' } as any;
    mockGetOfferingSchedule.mockResolvedValueOnce(schedule);
    mockGetCurrentSessionWindow.mockResolvedValueOnce(windowStatus);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseSchedule('off-1'), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockGetOfferingSchedule).toHaveBeenCalledWith('off-1', 'token');
    expect(mockGetCurrentSessionWindow).toHaveBeenCalledWith('off-1', 'token');
    expect(result.current.schedule).toEqual(schedule);
    expect(result.current.windowStatus).toEqual(windowStatus);
    expect(result.current.hasWeeks).toBe(true);

    queryClient.clear();
  });

  it('skips window fetch when skipWindowCheck is true', async () => {
    const schedule = { weeks: [] } as any;
    mockGetOfferingSchedule.mockResolvedValueOnce(schedule);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseSchedule('off-1', { skipWindowCheck: true }), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(mockGetOfferingSchedule).toHaveBeenCalledTimes(1);
    expect(mockGetCurrentSessionWindow).not.toHaveBeenCalled();
    expect(result.current.windowStatus).toBeNull();
    expect(result.current.hasWeeks).toBe(false);

    queryClient.clear();
  });

  it('exposes refresh that refetches both queries', async () => {
    const initialSchedule = { weeks: [] } as any;
    const initialWindow = { state: 'open' } as any;
    mockGetOfferingSchedule.mockResolvedValueOnce(initialSchedule);
    mockGetCurrentSessionWindow.mockResolvedValueOnce(initialWindow);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseSchedule('off-1'), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    const updatedSchedule = { weeks: [{ id: 'week-2' }] } as any;
    const updatedWindow = { state: 'closed' } as any;
    mockGetOfferingSchedule.mockResolvedValueOnce(updatedSchedule);
    mockGetCurrentSessionWindow.mockResolvedValueOnce(updatedWindow);

    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => expect(mockGetOfferingSchedule).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(mockGetCurrentSessionWindow).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.schedule).toEqual(updatedSchedule));
    await waitFor(() => expect(result.current.windowStatus).toEqual(updatedWindow));

    queryClient.clear();
  });

  it('surfaces errors from schedule query', async () => {
    mockGetOfferingSchedule.mockRejectedValueOnce(new Error('schedule failed'));
    mockGetCurrentSessionWindow.mockResolvedValueOnce(null as any);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseSchedule('off-1'), { wrapper });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.schedule).toBeNull();
    expect(result.current.windowStatus).toBeNull();
    expect(result.current.error?.message).toBe('schedule failed');

    queryClient.clear();
  });

  it('surfaces errors from window query when schedule succeeds', async () => {
    const schedule = { weeks: [] } as any;
    mockGetOfferingSchedule.mockResolvedValueOnce(schedule);
    mockGetCurrentSessionWindow.mockRejectedValueOnce(new Error('window failed'));

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseSchedule('off-1'), { wrapper });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.schedule).toEqual(schedule);
    expect(result.current.windowStatus).toBeNull();
    expect(result.current.error?.message).toBe('window failed');

    queryClient.clear();
  });
});
