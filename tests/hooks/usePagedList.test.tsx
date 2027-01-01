import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { usePagedList } from '@/hooks/usePagedList';

interface Row {
  id: string;
  title?: string;
}

interface RowPage {
  items: Row[];
  next_cursor?: string | null;
}

const KEY = ['rows'] as const;

function setup(fetchPage: jest.Mock, options: { enabled?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const view = renderHook(() => usePagedList<Row>({ queryKey: KEY, fetchPage, ...options }), { wrapper });
  return { client, ...view };
}

const page = (ids: string[], next_cursor: string | null = null): RowPage => ({
  items: ids.map(id => ({ id })),
  next_cursor,
});

const ids = (items: Row[]) => items.map(item => item.id);

describe('usePagedList', () => {
  it('loads the first page, then the next one with its cursor', async () => {
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a', 'b'], 'cursor-1'))
      .mockResolvedValueOnce(page(['c']));
    const { result } = setup(fetchPage);

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b']));
    expect(result.current.hasMore).toBe(true);
    expect(fetchPage).toHaveBeenLastCalledWith(null);

    await act(async () => { await result.current.loadMore(); });

    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b', 'c']));
    expect(fetchPage).toHaveBeenLastCalledWith('cursor-1');
    expect(result.current.hasMore).toBe(false);
  });

  it('shows a row once when two pages both return it', async () => {
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a', 'b'], 'cursor-1'))
      .mockResolvedValueOnce(page(['b', 'c']));
    const { result } = setup(fetchPage);
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => { await result.current.loadMore(); });

    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b', 'c']));
  });

  it('asks for the next page once when the list end is reached twice', async () => {
    let finish: (value: RowPage) => void = () => undefined;
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a'], 'cursor-1'))
      .mockImplementationOnce(() => new Promise<RowPage>(resolve => { finish = resolve; }));
    const { result } = setup(fetchPage);
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    act(() => {
      void result.current.loadMore();
      void result.current.loadMore();
    });
    await waitFor(() => expect(result.current.loadingMore).toBe(true));
    await act(async () => { await result.current.loadMore(); });
    await act(async () => { finish(page(['b'])); });

    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b']));
    expect(fetchPage).toHaveBeenCalledTimes(2);
  });

  it('does not ask for more after the last page', async () => {
    const fetchPage = jest.fn().mockResolvedValue(page(['a']));
    const { result } = setup(fetchPage);
    await waitFor(() => expect(ids(result.current.items)).toEqual(['a']));

    await act(async () => { await result.current.loadMore(); });

    expect(fetchPage).toHaveBeenCalledTimes(1);
  });

  it('pull to refresh starts again from the first page', async () => {
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a'], 'cursor-1'))
      .mockResolvedValueOnce(page(['b']))
      .mockResolvedValueOnce(page(['new', 'a'], 'cursor-2'));
    const { result } = setup(fetchPage);
    await waitFor(() => expect(result.current.hasMore).toBe(true));
    await act(async () => { await result.current.loadMore(); });
    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b']));

    await act(async () => { await result.current.refresh(); });

    await waitFor(() => expect(ids(result.current.items)).toEqual(['new', 'a']));
    expect(fetchPage).toHaveBeenCalledTimes(3);
    expect(fetchPage).toHaveBeenLastCalledWith(null);
    expect(result.current.refreshing).toBe(false);
  });

  it('is refreshing only while the user pulls, not on a background reload', async () => {
    let finish: (value: RowPage) => void = () => undefined;
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a']))
      .mockImplementation(() => new Promise<RowPage>(resolve => { finish = resolve; }));
    const { result, client } = setup(fetchPage);
    await waitFor(() => expect(ids(result.current.items)).toEqual(['a']));

    act(() => { void client.invalidateQueries({ queryKey: KEY }); });
    await waitFor(() => expect(fetchPage).toHaveBeenCalledTimes(2));
    expect(result.current.refreshing).toBe(false);
    await act(async () => { finish(page(['a'])); });

    act(() => { void result.current.refresh(); });
    await waitFor(() => expect(result.current.refreshing).toBe(true));
    await act(async () => { finish(page(['a'])); });
    await waitFor(() => expect(result.current.refreshing).toBe(false));
  });

  it('gives the API message when the first page fails, and recovers on refresh', async () => {
    const fetchPage = jest.fn()
      .mockRejectedValueOnce({ code: 'API_ERROR', message: 'Server is down.', status: 500 })
      .mockResolvedValueOnce(page(['a']));
    const { result } = setup(fetchPage);

    await waitFor(() => expect(result.current.error?.message).toBe('Server is down.'));
    expect(result.current.isEmpty).toBe(false);
    expect(result.current.loading).toBe(false);

    await act(async () => { await result.current.refresh(); });

    await waitFor(() => expect(ids(result.current.items)).toEqual(['a']));
    expect(result.current.error).toBeNull();
  });

  it('keeps the rows on screen when the next page fails', async () => {
    const fetchPage = jest.fn()
      .mockResolvedValueOnce(page(['a'], 'cursor-1'))
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(page(['b']));
    const { result } = setup(fetchPage);
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await act(async () => { await result.current.loadMore(); });
    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(ids(result.current.items)).toEqual(['a']);

    await act(async () => { await result.current.loadMore(); });
    await waitFor(() => expect(ids(result.current.items)).toEqual(['a', 'b']));
    expect(result.current.error).toBeNull();
  });

  it('is empty only after a successful answer with no rows', async () => {
    const fetchPage = jest.fn().mockResolvedValue(page([]));
    const { result } = setup(fetchPage);

    expect(result.current.isEmpty).toBe(false);
    await waitFor(() => expect(result.current.isEmpty).toBe(true));
  });

  it('does nothing while disabled', async () => {
    const fetchPage = jest.fn().mockResolvedValue(page(['a']));
    const { result } = setup(fetchPage, { enabled: false });

    await act(async () => {
      await result.current.refresh();
      await result.current.loadMore();
    });

    expect(fetchPage).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });
});
