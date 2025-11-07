import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { useCourseOffering } from '@/hooks/useCourseOffering';
import { useAuth } from '@/contexts/AuthContext';
import { getOffering } from '@/services/courses';

type AuthContextShape = ReturnType<typeof useAuth>;

type WrapperProps = {
  children: React.ReactNode;
};

jest.mock('@/contexts/AuthContext');
jest.mock('@/services/courses');

const mockUseAuth = jest.mocked(useAuth);
const mockGetOffering = jest.mocked(getOffering);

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

describe('useCourseOffering', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
    mockGetOffering.mockReset();
    mockUseAuth.mockReturnValue({ token: 'token' } as AuthContextShape);
  });

  it('fetches offering data when token and id exist', async () => {
    const offering = { id: 'off-1', course_id: 'course', label: 'Label' } as any;
    mockGetOffering.mockResolvedValueOnce(offering);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseOffering('off-1'), { wrapper });

    await waitFor(() => expect(result.current.hasData).toBe(true));

  expect(mockGetOffering).toHaveBeenCalledWith('off-1', 'token');
    expect(result.current.offering).toEqual(offering);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();

    queryClient.clear();
  });

  it('does not fetch when missing token', () => {
    mockUseAuth.mockReturnValue({ token: null } as AuthContextShape);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseOffering('off-1'), { wrapper });

    expect(result.current.offering).toBeNull();
    expect(result.current.hasData).toBe(false);
    expect(mockGetOffering).not.toHaveBeenCalled();

    queryClient.clear();
  });

  it('exposes refresh that refetches query', async () => {
    const offering = { id: 'off-1' } as any;
    const updatedOffering = { id: 'off-1', label: 'Updated' } as any;
    mockGetOffering.mockResolvedValueOnce(offering).mockResolvedValueOnce(updatedOffering);

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseOffering('off-1'), { wrapper });

  await waitFor(() => expect(result.current.hasData).toBe(true));

    await act(async () => {
      await result.current.refresh();
    });

  await waitFor(() => expect(mockGetOffering).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(result.current.offering).toEqual(updatedOffering));

    queryClient.clear();
  });

  it('provides error when query fails', async () => {
    mockGetOffering.mockRejectedValueOnce(new Error('fail'));

    const queryClient = createTestQueryClient();
    const wrapper = buildWrapper(queryClient);

    const { result } = renderHook(() => useCourseOffering('off-1'), { wrapper });

    await waitFor(() => expect(result.current.error).not.toBeNull());

    expect(result.current.offering).toBeNull();
    expect(result.current.error?.message).toBe('fail');
    expect(result.current.hasData).toBe(false);

    queryClient.clear();
  });
});
