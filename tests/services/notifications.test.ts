import { apiRequest } from '@/services/api/client';
import { ExpoPushNotificationDataSchema } from '@/schemas/notifications/notification';
import * as notifications from '@/services/notifications';
import { notificationPath } from '@/utils/notification-path';

jest.mock('@/services/api/client');

const row = (id: string, type: string) => ({
  id, type, title: 'T', message: 'M', priority: 'low', is_read: false, action_url: null,
  created_at: '2026-12-26T09:00:00+00:00',
});

describe('notifications', () => {
  beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    notifications.setAuthTokenProvider(() => 't');
  });

  it('loads every type the API sends, and one it might add later', async () => {
    const types = ['blog', 'blog_comment', 'forum_comment', 'announcement', 'brand_new'];
    jest.mocked(apiRequest).mockResolvedValue({
      notifications: types.map((type, i) => row(String(i), type)), unread_count: 5, server_time: 1,
    });

    const { notifications: items } = await notifications.notificationService.poll();

    expect(items.map((n) => n.type)).toEqual(['blog', 'blog_comment', 'forum_comment', 'announcement', 'system']);
  });

  it('keeps the link of a push whose type the app does not know', () => {
    const data = ExpoPushNotificationDataSchema.parse({ type: 'account_approved', action_url: '/dashboard' });
    expect(data).toMatchObject({ type: 'system', action_url: '/dashboard' });
  });

  it.each([
    ['/blog/my-post#comment-3', '/community/blog/my-post'],
    ['/forum/p1#reply-2', '/community/forum/p1'],
    ['/events/e1', '/events/e1'],
    ['/announcements/a1', '/announcements/a1'],
    ['/courses/c1/grades', '/hub/my-courses'],
    ['/dashboard', '/(main)'],
    ['/(main)/hub/course-invitations', '/(main)/hub/course-invitations'],
  ])('opens %s at %s', (url, screen) => {
    expect(notificationPath(url)).toBe(screen);
  });
});
