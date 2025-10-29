import { z } from 'zod';

// Notification Preferences Settings for each channel
export const NotificationChannelSettingsSchema = z.object({
  in_app: z.boolean().optional(),
  push: z.boolean().optional(),
  email: z.boolean().optional(),
});

// Notification Preferences Update (partial)
export const NotificationPreferencesUpdateSchema = z.object({
  account_updates: NotificationChannelSettingsSchema.optional(),
  announcements: NotificationChannelSettingsSchema.optional(),
  course_updates: NotificationChannelSettingsSchema.optional(),
  security_alerts: NotificationChannelSettingsSchema.optional(),
  blog_updates: NotificationChannelSettingsSchema.optional(),
  blog_comments: NotificationChannelSettingsSchema.optional(),
  forum_comments: NotificationChannelSettingsSchema.optional(),
  event_reminders: NotificationChannelSettingsSchema.optional(),
});

// Notification Preferences Response
export const NotificationPreferencesResponseSchema = z.object({
  account_updates: NotificationChannelSettingsSchema,
  announcements: NotificationChannelSettingsSchema,
  course_updates: NotificationChannelSettingsSchema,
  security_alerts: NotificationChannelSettingsSchema,
  blog_updates: NotificationChannelSettingsSchema,
  blog_comments: NotificationChannelSettingsSchema,
  forum_comments: NotificationChannelSettingsSchema,
  event_reminders: NotificationChannelSettingsSchema,
});

// User Notification Summary
export const UserNotificationSummarySchema = z.object({
  in_app: z.number().int().min(0),
  push: z.number().int().min(0),
  email: z.number().int().min(0),
});

export type NotificationChannelSettings = z.infer<typeof NotificationChannelSettingsSchema>;
export type NotificationPreferencesUpdate = z.infer<typeof NotificationPreferencesUpdateSchema>;
export type NotificationPreferencesResponse = z.infer<typeof NotificationPreferencesResponseSchema>;
export type UserNotificationSummary = z.infer<typeof UserNotificationSummarySchema>;
