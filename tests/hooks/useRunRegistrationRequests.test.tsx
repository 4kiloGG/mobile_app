import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRunRegistrationRequests } from '@/hooks/useRunRegistrationRequests';
import { listRunRegistrationRequests } from '@/services/course-runs';
import type { CourseRun } from '@/schemas/course-runs';

jest.mock('@/services/course-runs', () => ({ listRunRegistrationRequests: jest.fn() }));

const mockListRequests = jest.mocked(listRunRegistrationRequests);

describe('useRunRegistrationRequests', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('polls queued Telegram deliveries, then stops polling once the queue is empty', async () => {
    mockListRequests.mockReset();
    mockListRequests
      .mockResolvedValueOnce({ items: [], telegram_counts: { queued: 1, sent: 0, failed: 0, skipped: 0 } })
      .mockResolvedValueOnce({ items: [], telegram_counts: { queued: 0, sent: 1, failed: 0, skipped: 0 } });
    jest.useFakeTimers();
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result, unmount } = renderHook(
      () => useRunRegistrationRequests([{ id: 'run-1' } as CourseRun], 'token'),
      { wrapper },
    );

    await waitFor(() => {
      expect(mockListRequests).toHaveBeenCalledTimes(1);
      expect(result.current[0].data?.telegram_counts?.queued).toBe(1);
    });

    await act(async () => {
      await jest.advanceTimersByTimeAsync(2000);
    });
    await waitFor(() => expect(mockListRequests).toHaveBeenCalledTimes(2));
    expect(result.current[0].data?.telegram_counts?.sent).toBe(1);

    await act(async () => {
      await jest.advanceTimersByTimeAsync(4000);
    });
    expect(mockListRequests).toHaveBeenCalledTimes(2);

    unmount();
    client.clear();
  });

  it('parses telegram_counts: null from student registration requests response', () => {
    const { courseRegistrationRequestListResponseSchema } = require('@/schemas/course-runs');
    const parsed = courseRegistrationRequestListResponseSchema.safeParse({
      items: [],
      telegram_counts: null,
    });
    expect(parsed.success).toBe(true);
  });
});
