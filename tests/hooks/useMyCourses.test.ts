import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useMyCourses } from '@/hooks/useMyCourses';
import { useAuth } from '@/contexts/AuthContext';
import { getMyCourses } from '@/services/courses';
import type { MyCoursesResponse } from '@/services/courses';

type AuthContextShape = ReturnType<typeof useAuth>;

type WrapperProps = {
  children: React.ReactNode;
};

jest.mock('@/contexts/AuthContext');
jest.mock('@/services/courses');

const mockUseAuth = jest.mocked(useAuth);
const mockGetMyCourses = jest.mocked(getMyCourses);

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

describe('useMyCourses', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockGetMyCourses.mockReset();
    mockUseAuth.mockReturnValue({ token: 'token' } as AuthContextShape);
  });

  it('fetches courses when token exists', async () => {
    const response: MyCoursesResponse = {
      items: [{ course_id: 'course-1', code: 'BIO101', title: 'Biology', status: 'active', completed_at: null }],
    };
    mockGetMyCourses.mockResolvedValueOnce(response);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useMyCourses(), { wrapper });

    await waitFor(() => expect(result.current.hasData).toBe(true));

    expect(mockGetMyCourses).toHaveBeenCalledWith('token');
    expect(result.current.items).toEqual(response.items);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    queryClient.clear();
  });

  it('does not fetch when missing token', () => {
    mockUseAuth.mockReturnValue({ token: null } as AuthContextShape);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useMyCourses(), { wrapper });

    expect(result.current.items).toEqual([]);
    expect(result.current.hasData).toBe(false);
    expect(mockGetMyCourses).not.toHaveBeenCalled();

    queryClient.clear();
  });

  it('refresh refetches the query', async () => {
    const initial: MyCoursesResponse = {
      items: [{ course_id: 'course-1', code: 'BIO101', title: 'Biology', status: 'active', completed_at: null }],
    };
    const updated: MyCoursesResponse = {
      items: [{ course_id: 'course-1', code: 'BIO101', title: 'Biology', status: 'archived', completed_at: new Date('2024-01-01T00:00:00Z') }],
    };
    mockGetMyCourses.mockResolvedValueOnce(initial).mockResolvedValueOnce(updated);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useMyCourses(), { wrapper });

    await waitFor(() => expect(result.current.hasData).toBe(true));

    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => expect(mockGetMyCourses).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.items).toEqual(updated.items));

    queryClient.clear();
  });

  it('surfaces errors from the query', async () => {
    mockGetMyCourses.mockRejectedValueOnce(new Error('failed to load courses'));

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useMyCourses(), { wrapper });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.items).toEqual([]);
    expect(result.current.hasData).toBe(false);
    expect(result.current.error?.message).toBe('failed to load courses');

    queryClient.clear();
  });
});
