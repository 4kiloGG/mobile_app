import { eventKeys } from '@/services/cache/keys-events';
import { contentKeys } from '@/services/cache/keys-content';
import { getQueryClient } from '@/services/cache/queryClient';
import {
  getEvent,
  listEventAttendees,
  listEvents,
  listPastEvents,
  listUpcomingEvents,
} from '@/services/events/events';
import { deleteEvent, updateEvent } from '@/services/events/eventsAdmin';

jest.mock('@/services/api/client', () => ({
  apiGet: jest.fn(),
  apiPost: jest.fn(),
  apiPut: jest.fn(),
  apiDelete: jest.fn(),
  apiRequest: jest.fn(),
}));

const { apiGet, apiDelete, apiRequest } = jest.requireMock('@/services/api/client') as {
  apiGet: jest.Mock;
  apiDelete: jest.Mock;
  apiRequest: jest.Mock;
};

const event = (over: Record<string, unknown> = {}) => ({
  id: 'e1',
  title: 'Retreat',
  starts_at: '2026-12-30T09:00:00Z',
  ends_at: '2026-12-30T12:00:00Z',
  created_at: '2026-12-20T09:00:00Z',
  attended: false,
  ...over,
});

describe('events service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('lists upcoming events with when=upcoming and paging params', async () => {
    apiGet.mockResolvedValueOnce({ items: [event({ attended: true })], next_cursor: 'c1' });

    const page = await listEvents({ when: 'upcoming', days: 30, limit: 10 }, 'tok');

    expect(apiGet).toHaveBeenCalledWith('/events?when=upcoming&days=30&limit=10', 'tok');
    expect(page.items[0].attended).toBe(true);
    expect(page.next_cursor).toBe('c1');
  });

  it('lists past events with when=past and its own cursor', async () => {
    apiGet.mockResolvedValueOnce({ items: [event({ id: 'old' })], next_cursor: null });

    const page = await listEvents({ when: 'past', limit: 10, cursor: 'past-cursor' }, 'tok');

    expect(apiGet).toHaveBeenCalledWith('/events?when=past&limit=10&cursor=past-cursor', 'tok');
    expect(page.items.map(item => item.id)).toEqual(['old']);
  });

  it('keeps listUpcomingEvents and listPastEvents on the right routes', async () => {
    apiGet
      .mockResolvedValueOnce({ items: [], next_cursor: null })
      .mockResolvedValueOnce({ items: [], next_cursor: null });

    await listUpcomingEvents({ days: 30, limit: 10 }, 'tok');
    await listPastEvents({ limit: 10, cursor: 'p1' }, 'tok');

    expect(apiGet.mock.calls[0][0]).toBe('/events?when=upcoming&days=30&limit=10');
    expect(apiGet.mock.calls[1][0]).toBe('/events?when=past&limit=10&cursor=p1');
  });

  it('forwards event_type_id when filtering upcoming events', async () => {
    apiGet.mockResolvedValueOnce({ items: [], next_cursor: null });

    await listUpcomingEvents({ days: 30, event_type_id: 'type-1', limit: 10 }, 'tok');

    expect(apiGet).toHaveBeenCalledWith(
      '/events?when=upcoming&days=30&event_type_id=type-1&limit=10',
      'tok'
    );
  });

  it('fetches one event with the token so the attended flag is the student’s', async () => {
    apiGet.mockResolvedValueOnce(event({ attended: true }));

    const result = await getEvent('e1', 'tok');

    expect(apiGet).toHaveBeenCalledWith('/events/e1', 'tok');
    expect(result.attended).toBe(true);
  });

  it('loads event attendees for staff', async () => {
    apiGet.mockResolvedValueOnce({
      items: [{ name: 'Student Demo', batch_year: 2017, timestamp: '2026-12-20T10:00:00Z', method: 'qr' }],
    });

    const attendees = await listEventAttendees('e1', 'staff-token');

    expect(apiGet).toHaveBeenCalledWith('/events/e1/attendees', 'staff-token');
    expect(attendees).toEqual([
      { name: 'Student Demo', batch_year: 2017, timestamp: '2026-12-20T10:00:00Z', method: 'qr' },
    ]);
  });

  it('refreshes event lists and home events after a delete', async () => {
    const client = getQueryClient();
    const invalidateSpy = jest.spyOn(client, 'invalidateQueries');
    const removeSpy = jest.spyOn(client, 'removeQueries');
    apiDelete.mockResolvedValueOnce(undefined);

    await deleteEvent('e1', 'tok');

    expect(apiDelete).toHaveBeenCalledWith('/events/e1', 'tok');
    expect(removeSpy).toHaveBeenCalledWith({ queryKey: eventKeys.detail('e1') });
    expect(removeSpy).toHaveBeenCalledWith({ queryKey: eventKeys.attendees('e1') });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: eventKeys.lists() });
    expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: contentKeys.home.events() });
  });

  it('refreshes event lists after an update', async () => {
    const client = getQueryClient();
    const spy = jest.spyOn(client, 'invalidateQueries');
    apiRequest.mockResolvedValueOnce(event({ title: 'New title' }));

    await updateEvent('e1', { title: 'New title' }, 'tok');

    expect(spy).toHaveBeenCalledWith({ queryKey: eventKeys.all });
    expect(spy).toHaveBeenCalledWith({ queryKey: contentKeys.home.events() });
  });
});
