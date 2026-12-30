import { z } from 'zod';

export const broadcastTargetTypeSchema = z.enum([
  'all_users', 'students', 'teachers', 'admins', 'specific_users', 'active_users',
]);
export const broadcastPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);

export const broadcastChannelsSchema = z.object({
  email: z.boolean(),
  push: z.boolean(),
  in_app: z.boolean(),
});

export const broadcastResponseSchema = z.object({
  broadcast_id: z.string(),
  target_count: z.number().int().nonnegative(),
  message: z.string(),
  status: z.string(),
  scheduled_for: z.string().nullable().optional(),
  created_at: z.string(),
});

export const broadcastHistorySchema = z.object({
  id: z.string(),
  title: z.string(),
  message: z.string(),
  target_type: z.string(),
  target_count: z.number().int().nonnegative(),
  sent_count: z.number().int().nonnegative(),
  failed_count: z.number().int().nonnegative(),
  priority: z.string(),
  channels: z.record(z.string(), z.boolean()),
  created_by: z.string(),
  created_at: z.string(),
  completed_at: z.string().nullable().optional(),
  status: z.string(),
});

export const broadcastStatsSchema = z.object({
  total_broadcasts: z.number().int().nonnegative(),
  total_recipients: z.number().int().nonnegative(),
  success_rate: z.number(),
  recent_broadcasts: z.array(broadcastHistorySchema),
  channel_usage: z.record(z.string(), z.number()),
  priority_distribution: z.record(z.string(), z.number()),
});

export const quickBroadcastResponseSchema = z.object({
  message: z.string(),
  broadcast_id: z.string(),
  target_count: z.number().int().nonnegative(),
  status: z.string(),
});

export const pushAdminStatsSchema = z.object({
  total_devices: z.number().int().nonnegative(),
  active_devices: z.number().int().nonnegative(),
  platform_breakdown: z.record(z.string(), z.object({
    total: z.number().int().nonnegative(),
    active: z.number().int().nonnegative(),
  })),
});

export type BroadcastTargetType = z.infer<typeof broadcastTargetTypeSchema>;
export type BroadcastPriority = z.infer<typeof broadcastPrioritySchema>;
export type BroadcastChannels = z.infer<typeof broadcastChannelsSchema>;
export type BroadcastResponse = z.infer<typeof broadcastResponseSchema>;
export type BroadcastHistory = z.infer<typeof broadcastHistorySchema>;
export type BroadcastStats = z.infer<typeof broadcastStatsSchema>;
export type QuickBroadcastResponse = z.infer<typeof quickBroadcastResponseSchema>;
export type PushAdminStats = z.infer<typeof pushAdminStatsSchema>;
