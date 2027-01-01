import { apiGet, apiPost } from './api/client';
import {
  broadcastHistorySchema,
  broadcastResponseSchema,
  broadcastStatsSchema,
  pushAdminStatsSchema,
  quickBroadcastResponseSchema,
  type BroadcastChannels,
  type BroadcastHistory,
  type BroadcastPriority,
  type BroadcastResponse,
  type BroadcastStats,
  type BroadcastTargetType,
  type PushAdminStats,
  type QuickBroadcastResponse,
} from '@/schemas/broadcast';

export interface SendBroadcastPayload {
  title: string;
  message: string;
  target_type: BroadcastTargetType;
  target_user_ids?: string[];
  priority: BroadcastPriority;
  channels: BroadcastChannels;
}

export async function sendBroadcast(token: string, payload: SendBroadcastPayload): Promise<BroadcastResponse> {
  const raw = await apiPost('/admin/broadcast/send', payload, token);
  const parsed = broadcastResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed broadcast response');
  return parsed.data;
}

export async function previewBroadcastTargets(
  token: string,
  targetType: BroadcastTargetType,
): Promise<{ target_type: BroadcastTargetType; target_count: number; preview_user_ids: string[]; message: string }> {
  const raw = await apiGet(`/admin/broadcast/preview-targets/${encodeURIComponent(targetType)}`, token);
  if (!raw || raw.target_type !== targetType || !Number.isInteger(raw.target_count) || !Array.isArray(raw.preview_user_ids)) {
    throw new Error('Malformed broadcast target preview');
  }
  return raw;
}

export async function getBroadcastHistory(token: string): Promise<BroadcastHistory[]> {
  const raw = await apiGet('/admin/broadcast/history?limit=10', token);
  const parsed = broadcastHistorySchema.array().safeParse(raw);
  if (!parsed.success) throw new Error('Malformed broadcast history response');
  return parsed.data;
}

export async function getBroadcastStats(token: string): Promise<BroadcastStats> {
  const raw = await apiGet('/admin/broadcast/stats', token);
  const parsed = broadcastStatsSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed broadcast stats response');
  return parsed.data;
}

export async function sendQuickBroadcast(
  token: string,
  payload: { title: string; message: string; target_type?: BroadcastTargetType },
): Promise<QuickBroadcastResponse> {
  const qs = new URLSearchParams({
    title: payload.title,
    message: payload.message,
    target_type: payload.target_type ?? 'all_users',
  });
  const raw = await apiPost(`/admin/broadcast/quick-send?${qs.toString()}`, {}, token);
  const parsed = quickBroadcastResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed quick broadcast response');
  return parsed.data;
}

export async function getPushAdminStats(token: string): Promise<PushAdminStats> {
  const raw = await apiGet('/push/admin/stats', token);
  const parsed = pushAdminStatsSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Malformed push stats response');
  return parsed.data;
}
