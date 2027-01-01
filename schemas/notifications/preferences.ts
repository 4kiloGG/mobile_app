import { z } from 'zod';

export const NOTIFICATION_TYPES = [
  'announcements',
  'event_reminders',
  'course_updates',
  'account_updates',
  'security_alerts',
  'blog_updates',
  'blog_comments',
  'forum_comments',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
export type NotificationChannel = 'in_app' | 'push' | 'email';
export type ChannelSettings = Record<NotificationChannel, boolean>;
export type NotificationPreferences = Partial<Record<NotificationType, ChannelSettings>>;

const isKnownType = (type: string): type is NotificationType =>
  (NOTIFICATION_TYPES as readonly string[]).includes(type);

/** The API sends one row per notification type; the app reads them by type. Types it doesn't know are skipped. */
export const NotificationPreferencesSchema = z
  .object({
    preferences: z.array(
      z.object({
        notification_type: z.string(),
        in_app_enabled: z.boolean(),
        push_enabled: z.boolean(),
        email_enabled: z.boolean(),
      }),
    ),
  })
  .transform(({ preferences }) => {
    const byType: NotificationPreferences = {};
    for (const row of preferences) {
      if (!isKnownType(row.notification_type)) continue;
      byType[row.notification_type] = {
        in_app: row.in_app_enabled,
        push: row.push_enabled,
        email: row.email_enabled,
      };
    }
    return byType;
  });
