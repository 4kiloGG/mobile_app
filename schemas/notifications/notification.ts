import { z } from 'zod';

// Notification priority levels (mirrors backend enum)
export const NotificationPriority = z.enum(['low', 'medium', 'high']);

// Notification types (mirrors backend enum). Read them with `ReceivedType`, so a type added
// to the backend later can't make the whole list fail to load.
export const NotificationType = z.enum([
  'account',
  'announcement',
  'blog',
  'blog_comment',
  'forum_comment',
  'course',
  'security',
  'system',
  'social',
]);

const ReceivedType = NotificationType.optional().default('system').catch('system');

// Core notification schema based on backend API - flexible for development
export const NotificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  type: ReceivedType,
  priority: NotificationPriority.optional().default('medium'), // Default to medium if not specified
  is_read: z.boolean().default(false),
  action_url: z.string().nullable().optional(), // Deep link URL
  created_at: z.string(), // Be flexible with datetime format for now
  updated_at: z.string().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
});

// Polling response schema - flexible for backend compatibility
export const NotificationPollResponseSchema = z.object({
  notifications: z.array(NotificationSchema),
  unread_count: z.number().int().min(0),
  server_time: z.number().int(),
  suggested_interval: z.number().int().min(1000).max(600000).optional().default(15000),
  has_more: z.boolean().optional().default(false),
});

// Unread count response schema
export const UnreadCountResponseSchema = z.object({
  unread_count: z.number().int().min(0),
  server_time: z.number().int().optional(),
});

// Mark as read response schema
export const MarkAsReadResponseSchema = z.object({
  message: z.string().optional(),
  marked_count: z.number().int().min(0).optional(),
  success: z.boolean().optional(),
});

// Request parameters for polling
export const NotificationPollParamsSchema = z.object({
  since: z.string().optional(), // Unix timestamp as string
  limit: z.number().int().min(1).max(100).default(20),
});

// Export TypeScript types
export type Notification = z.infer<typeof NotificationSchema>;
export type NotificationPriority = z.infer<typeof NotificationPriority>;
export type NotificationType = z.infer<typeof NotificationType>;
export type NotificationPollResponse = z.infer<typeof NotificationPollResponseSchema>;
export type UnreadCountResponse = z.infer<typeof UnreadCountResponseSchema>;
export type MarkAsReadResponse = z.infer<typeof MarkAsReadResponseSchema>;
export type NotificationPollParams = z.infer<typeof NotificationPollParamsSchema>;

// Notification display helpers
export const getNotificationIcon = (type: NotificationType): string => {
  switch (type) {
    case 'account': return '🎉';
    case 'announcement': return '📢';
    case 'course': return '📚';
    case 'blog': return '📝';
    case 'blog_comment':
    case 'forum_comment':
    case 'social': return '💬';
    case 'system': return '⚙️';
    case 'security': return '🔒';
    default: return '🔔';
  }
};

export const getPriorityColor = (priority: NotificationPriority): string => {
  switch (priority) {
    case 'low': return '#6B7280'; // gray-500
    case 'medium': return '#3B82F6'; // blue-500
    case 'high': return '#F59E0B'; // yellow-500
    default: return '#6B7280';
  }
};

// ===== EXPO PUSH NOTIFICATION SCHEMAS =====

// Expo token patterns evolve across SDK versions; accept the common shapes
const ExpoTokenSchema = z.string().min(10);

// Device registration request schema aligned with backend expectations
export const DeviceRegistrationRequestSchema = z.object({
  token: ExpoTokenSchema,
  platform: z.enum(['ios', 'android', 'web']).default('android'),
  device_name: z.string().min(2).max(100).optional(),
});

// Device registration response schema
export const DeviceRegistrationResponseSchema = z.object({
  message: z.string(),
  token_id: z.string(),
});

// Unregister device request schema
export const UnregisterDeviceRequestSchema = z.object({
  token: ExpoTokenSchema,
});

// Test push notification request schema
export const TestPushRequestSchema = z.object({
  user_id: z.string().uuid(),
  title: z.string(),
  body: z.string(),
  data: z.object({
    type: z.string(),
    action: z.string().optional(),
    action_url: z.string().optional(),
  }).optional(),
});

// Push notification data schema (received from Expo)
export const ExpoPushNotificationDataSchema = z.object({
  type: ReceivedType,
  priority: NotificationPriority.optional().default('medium'),
  action_url: z.string().optional(),
  notification_id: z.string().optional(), // For marking as read
  user_id: z.string().optional(),
});

// Export Expo Push types
export type DeviceRegistrationRequest = z.infer<typeof DeviceRegistrationRequestSchema>;
export type DeviceRegistrationResponse = z.infer<typeof DeviceRegistrationResponseSchema>;
export type UnregisterDeviceRequest = z.infer<typeof UnregisterDeviceRequestSchema>;
export type TestPushRequest = z.infer<typeof TestPushRequestSchema>;
export type ExpoPushNotificationData = z.infer<typeof ExpoPushNotificationDataSchema>;