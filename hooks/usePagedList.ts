import { useCallback, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import type { InfiniteData, QueryKey } from '@tanstack/react-query';

export interface Page<T> {
  items: T[];
  next_cursor?: string | null;
}

interface UsePagedListOptions<T> {
  /** Put every filter in the key, so each filter keeps its own list. */
  queryKey: QueryKey;
  /** Called with null for the first page, then with the `next_cursor` of the page before. */
  fetchPage: (cursor: string | null) => Promise<Page<T>>;
  enabled?: boolean;
}

export interface PagedList<T> {
  items: T[];
  /** First load, with nothing to show yet. */
  loading: boolean;
  /** The user pulled to refresh. Background reloads don't count. */
  refreshing: boolean;
  loadingMore: boolean;
  /** Rows already loaded stay in `items`, so check both. */
  error: { message: string; status?: number } | null;
  hasMore: boolean;
  isEmpty: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
}

function toError(error: unknown): PagedList<unknown>['error'] {
  if (!error) return null;
  const { message, status } = error as { message?: string; status?: number };
  return { message: message || 'Failed to load.', status };
}

/**
 * One list for every endpoint that pages with `next_cursor`.
 * To reload it after an edit, invalidate its query key.
 */
export function usePagedList<T extends { id: string }>({
  queryKey,
  fetchPage,
  enabled = true,
}: UsePagedListOptions<T>): PagedList<T> {
  const client = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);

  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: lastPage => lastPage.next_cursor || undefined,
    enabled,
  });
  const { data, hasNextPage, isFetching, refetch, fetchNextPage } = query;

  // A row added while the user scrolls can push another row onto the next page too.
  const items = useMemo(() => {
    const byId = new Map<string, T>();
    data?.pages.forEach(page => page.items.forEach(item => {
      if (!byId.has(item.id)) byId.set(item.id, item);
    }));
    return [...byId.values()];
  }, [data]);

  const refresh = async () => {
    if (!enabled) return;
    setRefreshing(true);
    try {
      // Without this, a refresh reloads every page the user has scrolled through.
      client.setQueryData<InfiniteData<Page<T>, string | null>>(queryKey, old => old && {
        pages: old.pages.slice(0, 1),
        pageParams: old.pageParams.slice(0, 1),
      });
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const loadMore = useCallback(async () => {
    if (!enabled || !hasNextPage || isFetching) return;
    await fetchNextPage({ cancelRefetch: false });
  }, [enabled, hasNextPage, isFetching, fetchNextPage]);

  return {
    items,
    loading: query.isLoading,
    refreshing,
    loadingMore: query.isFetchingNextPage,
    error: toError(query.error),
    hasMore: hasNextPage,
    isEmpty: query.isSuccess && items.length === 0,
    refresh,
    loadMore,
  };
}
