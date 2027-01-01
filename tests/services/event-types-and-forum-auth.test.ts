import { fetchForumComments, fetchForumPost, fetchForumPosts } from '@/services/forum';
import { listEventTypes } from '@/services/events/events';
import { createEventType, updateEventType } from '@/services/events/eventsAdmin';

describe('event types service and forum auth headers', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('forwards bearer token on forum read calls', async () => {
    const post = {
      id: 'fp-1',
      title: 'Title',
      body_markdown: 'Body',
      author_user_id: 'u-1',
      category: 'general',
      locked: false,
      images: [],
      tags: [],
      comment_count: 0,
      created_at: '2026-12-24T09:00:00Z',
      updated_at: '2026-12-24T09:00:00Z',
    };
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ items: [post], next_cursor: null }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify(post) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ items: [], next_cursor: null }) });
    global.fetch = fetchMock as any;

    await fetchForumPosts({ limit: 10 }, 'my-jwt');
    await fetchForumPost('fp-1', 'my-jwt');
    await fetchForumComments('fp-1', { limit: 10 }, 'my-jwt');

    for (const call of fetchMock.mock.calls) {
      expect(call[1].headers.Authorization).toBe('Bearer my-jwt');
    }
  });

  it('calls event type endpoints and methods', async () => {
    const et = { id: 'et-1', slug: 'fellowship', name: 'Fellowship', active: true, sort_order: 1 };
    const fetchMock = jest.fn()
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ items: [et] }) })
      .mockResolvedValueOnce({ ok: true, status: 201, text: async () => JSON.stringify({ ...et, id: 'et-2', name: 'Prayer' }) })
      .mockResolvedValueOnce({ ok: true, status: 200, text: async () => JSON.stringify({ ...et, active: false }) });
    global.fetch = fetchMock as any;

    expect((await listEventTypes(true, 'admin-jwt')).length).toBe(1);
    expect((await createEventType({ name: 'Prayer' }, 'admin-jwt')).name).toBe('Prayer');
    expect((await updateEventType('et-1', { active: false }, 'admin-jwt')).active).toBe(false);

    expect(fetchMock.mock.calls[0][0]).toContain('/events/types?include_inactive=true');
    expect(fetchMock.mock.calls[1][1].method).toBe('POST');
    expect(fetchMock.mock.calls[2][1].method).toBe('PATCH');
  });
});
