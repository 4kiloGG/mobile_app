import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCourseResources } from '@/hooks/useCourseResources';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseResources } from '@/services/courses';
import type { CourseResourcesList } from '@/services/courses';

type AuthContextShape = ReturnType<typeof useAuth>;

type WrapperProps = {
  children: React.ReactNode;
};

jest.mock('@/contexts/AuthContext');
jest.mock('@/services/courses');

const mockUseAuth = jest.mocked(useAuth);
const mockGetCourseResources = jest.mocked(getCourseResources);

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

describe('useCourseResources', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockGetCourseResources.mockReset();
    mockUseAuth.mockReturnValue({ token: 'token' } as AuthContextShape);
  });

  it('fetches resources when token and course id exist', async () => {
    const response: CourseResourcesList = {
      items: [
        {
          id: 'res-1',
          course_id: 'course-1',
          title: 'Intro',
          session_date: new Date('2024-01-01T00:00:00Z'),
          resource_type: 'audio',
          url: 'https://example.com/audio.mp3',
          cover_image_url: null,
          duration_sec: 600,
          metadata: {},
          created_at: new Date('2024-01-01T00:00:00Z'),
        },
      ],
    };
    mockGetCourseResources.mockResolvedValueOnce(response);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseResources('course-1'), { wrapper });

    await waitFor(() => expect(result.current.hasData).toBe(true));

    expect(mockGetCourseResources).toHaveBeenCalledWith('token', 'course-1');
    expect(result.current.items).toEqual(response.items);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    queryClient.clear();
  });

  it('does not fetch when missing token', () => {
    mockUseAuth.mockReturnValue({ token: null } as AuthContextShape);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseResources('course-1'), { wrapper });

    expect(result.current.items).toEqual([]);
    expect(result.current.hasData).toBe(false);
    expect(mockGetCourseResources).not.toHaveBeenCalled();

    queryClient.clear();
  });

  it('refresh refetches the query', async () => {
    const initial: CourseResourcesList = {
      items: [
        {
          id: 'res-1',
          course_id: 'course-1',
          title: 'Intro',
          session_date: new Date('2024-01-01T00:00:00Z'),
          resource_type: 'audio',
          url: 'https://example.com/audio.mp3',
          cover_image_url: null,
          duration_sec: 600,
          metadata: {},
          created_at: new Date('2024-01-01T00:00:00Z'),
        },
      ],
    };
    const updated: CourseResourcesList = {
      items: [
        {
          id: 'res-1',
          course_id: 'course-1',
          title: 'Intro Updated',
          session_date: new Date('2024-01-01T00:00:00Z'),
          resource_type: 'audio',
          url: 'https://example.com/audio.mp3',
          cover_image_url: null,
          duration_sec: 650,
          metadata: {},
          created_at: new Date('2024-01-01T00:00:00Z'),
        },
      ],
    };
    mockGetCourseResources.mockResolvedValueOnce(initial).mockResolvedValueOnce(updated);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseResources('course-1'), { wrapper });

    await waitFor(() => expect(result.current.hasData).toBe(true));

    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => expect(mockGetCourseResources).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.items).toEqual(updated.items));

    queryClient.clear();
  });

  it('surfaces errors from the query', async () => {
    mockGetCourseResources.mockRejectedValueOnce(new Error('load failed'));

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseResources('course-1'), { wrapper });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.items).toEqual([]);
    expect(result.current.hasData).toBe(false);
    expect(result.current.error?.message).toBe('load failed');

    queryClient.clear();
  });
});
