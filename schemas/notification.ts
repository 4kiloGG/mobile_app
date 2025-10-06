import { z } from 'zod';

// Notification priority levels
export const NotificationPriority = z.enum(['low', 'medium', 'high', 'urgent']);

// Notification types
export const NotificationType = z.enum([
  'account',        // Account approval/rejection
  'announcement',   // New announcements
  'course',         // Course updates
  'comment',        // Blog/forum comments
  'event',          // Event updates
  'system'          // System notifications
]);

// Core notification schema based on backend API - flexible for development
export const NotificationSchema = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  type: NotificationType.optional().default('system'), // Default to system if not specified
  priority: NotificationPriority.optional().default('medium'), // Default to medium if not specified
  is_read: z.boolean().default(false),
  action_url: z.string().nullable().optional(), // Deep link URL
  created_at: z.string(), // Be flexible with datetime format for now
  updated_at: z.string().optional(),
});

// Polling response schema - flexible for backend compatibility
export const NotificationPollResponseSchema = z.object({
  notifications: z.array(NotificationSchema),
  unread_count: z.number().int().min(0),
  suggested_interval_ms: z.number().int().min(5000).max(60000).optional().default(15000), // Default 15s
  has_more: z.boolean().optional().default(false),
});

// Unread count response schema
export const UnreadCountResponseSchema = z.object({
  count: z.number().int().min(0),
});

// Mark as read response schema
export const MarkAsReadResponseSchema = z.object({
  success: z.boolean(),
  marked_count: z.number().int().min(0).optional(), // For mark all read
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
    case 'comment': return '💬';
    case 'event': return '📅';
    case 'system': return '⚙️';
    default: return '🔔';
  }
};

export const getPriorityColor = (priority: NotificationPriority): string => {
  switch (priority) {
    case 'low': return '#6B7280'; // gray-500
    case 'medium': return '#3B82F6'; // blue-500
    case 'high': return '#F59E0B'; // yellow-500
    case 'urgent': return '#EF4444'; // red-500
    default: return '#6B7280';
  }
};