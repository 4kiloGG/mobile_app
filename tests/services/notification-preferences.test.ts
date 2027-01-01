import { NotificationPreferencesSchema } from '@/schemas/notifications/preferences';
import { getNotificationPreferences, updateNotificationPreferences } from '@/services/notifications/preferences';
import { apiGet, apiPut } from '@/services/api/client';

jest.mock('@/services/api/client', () => ({ apiGet: jest.fn(), apiPut: jest.fn() }));

const row = (notification_type: string, on = true) => ({
  notification_type,
  email_enabled: false,
  push_enabled: on,
  in_app_enabled: true,
});
// The shape GET and PUT /notifications/preferences/ return.
const response = { user_id: 'u1', preferences: [row('announcements'), row('forum_comments', false)] };

it('reads the rows the API sends, by type', () => {
  expect(NotificationPreferencesSchema.parse(response)).toEqual({
    announcements: { in_app: true, push: true, email: false },
    forum_comments: { in_app: true, push: false, email: false },
  });
});

it('skips a notification type this version of the app does not know', () => {
  const parsed = NotificationPreferencesSchema.parse({ preferences: [row('announcements'), row('something_new')] });
  expect(Object.keys(parsed)).toEqual(['announcements']);
});

it('sends the token with both calls', async () => {
  (apiGet as jest.Mock).mockResolvedValue(response);
  (apiPut as jest.Mock).mockResolvedValue(response);
  await getNotificationPreferences('tok');
  expect(apiGet).toHaveBeenCalledWith('/notifications/preferences/', 'tok');
  const update = { announcements: { in_app: true, push: false, email: false } };
  await updateNotificationPreferences('tok', update);
  expect(apiPut).toHaveBeenCalledWith('/notifications/preferences/', update, 'tok');
});
