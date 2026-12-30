import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useEventsList, EVENTS_PAGE_SIZE } from '@/hooks/useEventsList';
import { listEvents } from '@/services/events/events';
import { queryWrapper } from '../helpers/query';

jest.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ token: 'token' }) }));
jest.mock('@/services/events/events');

const page = (ids: string[], next_cursor: string | null = null) => ({
  items: ids.map(id => ({ id, title: id, starts_at: '2026-12-30T09:00:00Z' })),
  next_cursor,
});

describe('useEventsList', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(listEvents).mockImplementation(async (params: any) => {
      if (params?.when === 'past') {
        return params.cursor ? page(['p2']) : page(['p1'], 'past-cursor');
      }
      return params?.cursor ? page(['u2']) : page(['u1'], 'upcoming-cursor');
    });
  });

  it('pages upcoming and past lists independently', async () => {
    const { wrapper } = queryWrapper();
    const { result } = renderHook(
      () => ({
        upcoming: useEventsList('upcoming'),
        past: useEventsList('past'),
      }),
      { wrapper }
    );

    await waitFor(() => expect(result.current.upcoming.items.map(e => e.id)).toEqual(['u1']));
    await waitFor(() => expect(result.current.past.items.map(e => e.id)).toEqual(['p1']));

    expect(listEvents).toHaveBeenCalledWith(
      { when: 'upcoming', limit: EVENTS_PAGE_SIZE, cursor: undefined },
      'token'
    );
    expect(listEvents).toHaveBeenCalledWith(
      { when: 'past', limit: EVENTS_PAGE_SIZE, cursor: undefined },
      'token'
    );

    await act(async () => {
      await result.current.upcoming.loadMore();
    });

    await waitFor(() =>
      expect(result.current.upcoming.items.map(e => e.id)).toEqual(['u1', 'u2'])
    );
    expect(listEvents).toHaveBeenCalledWith(
      { when: 'upcoming', limit: EVENTS_PAGE_SIZE, cursor: 'upcoming-cursor' },
      'token'
    );
    expect(result.current.upcoming.hasMore).toBe(false);
    // The past list has its own cursor and did not move.
    expect(result.current.past.items.map(e => e.id)).toEqual(['p1']);
    expect(result.current.past.hasMore).toBe(true);

    await act(async () => {
      await result.current.past.loadMore();
    });

    await waitFor(() => expect(result.current.past.items.map(e => e.id)).toEqual(['p1', 'p2']));
    expect(listEvents).toHaveBeenCalledWith(
      { when: 'past', limit: EVENTS_PAGE_SIZE, cursor: 'past-cursor' },
      'token'
    );
    expect(result.current.past.hasMore).toBe(false);
  });
});
