import { apiGet, apiPut } from '@/services/api/client';
import { NotificationPreferences, NotificationPreferencesSchema } from '@/schemas/notifications/preferences';

const PATH = '/notifications/preferences/';

export async function getNotificationPreferences(token: string): Promise<NotificationPreferences> {
  return NotificationPreferencesSchema.parse(await apiGet(PATH, token));
}

export async function updateNotificationPreferences(
  token: string,
  update: NotificationPreferences,
): Promise<NotificationPreferences> {
  return NotificationPreferencesSchema.parse(await apiPut(PATH, update, token));
}
