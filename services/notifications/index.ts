import { apiRequest } from '@/services/api/client';
import {
  Notification,
  NotificationPollResponse,
  NotificationPollResponseSchema,
  UnreadCountResponse,
  UnreadCountResponseSchema,
  MarkAsReadResponse,
  MarkAsReadResponseSchema,
  NotificationPollParams,
} from '@/schemas/notifications/notification';

// Simple error class for notifications
class NotificationError extends Error {
  constructor(message: string, public status: number = 500) {
    super(message);
    this.name = 'NotificationError';
  }
}

// Get auth token function - will be set by auth context
let getAuthToken: (() => string | null) | null = null;

export function setAuthTokenProvider(provider: () => string | null) {
  getAuthToken = provider;
}

class NotificationService {
  private baseUrl = '/notifications';

  /**
   * Smart polling endpoint - the core of our notification system
   */
  async poll(params?: NotificationPollParams): Promise<NotificationPollResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new NotificationError('No authentication token available', 401);
      }

      const searchParams = new URLSearchParams();
      if (params?.since) {
        console.log('Original since parameter:', params.since);
        let timestamp = params.since.trim();
        if (/^\d+$/.test(timestamp)) {
          // Normalize seconds-based values to milliseconds
          if (timestamp.length <= 10) {
            const msValue = Number.parseInt(timestamp, 10) * 1000;
            timestamp = msValue.toString();
            console.log('Converted seconds to milliseconds:', params.since, '->', timestamp);
          }
        } else {
          const msValue = new Date(params.since).getTime();
          if (!Number.isNaN(msValue)) {
            timestamp = Math.floor(msValue).toString();
            console.log('Converted ISO to milliseconds:', params.since, '->', timestamp);
          } else {
            console.warn('Invalid since parameter, skipping:', params.since);
            timestamp = '';
          }
        }
        if (timestamp) {
          searchParams.append('since', timestamp);
        }
      }
      if (params?.limit) searchParams.append('limit', params.limit.toString());

      const url = `${this.baseUrl}/poll${searchParams.toString() ? `?${searchParams}` : ''}`;
      
      const response = await apiRequest<any>(url, {
        method: 'GET',
        token,
      });

      console.log('Backend notification response:', JSON.stringify(response, null, 2));

      // Add fallback values for missing fields
      const normalizedResponse = {
        notifications: response.notifications || [],
        unread_count: response.unread_count ?? 0,
        suggested_interval: response.suggested_interval ?? response.suggested_interval_ms ?? 15000,
        server_time: response.server_time ?? Date.now(),
        has_more: response.has_more ?? false,
        ...response,
      };

      console.log('Normalized response:', JSON.stringify(normalizedResponse, null, 2));
      return NotificationPollResponseSchema.parse(normalizedResponse);
    } catch (error) {
      console.error('Failed to poll notifications:', error);
      if (error instanceof Error && error.message.includes('401')) {
        throw new NotificationError('Authentication failed', 401);
      }
      throw new NotificationError('Failed to fetch notifications', 500);
    }
  }

  async getUnreadCount(): Promise<UnreadCountResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new NotificationError('No authentication token available', 401);
      }

      const response = await apiRequest<UnreadCountResponse>(`${this.baseUrl}/unread-count`, {
        method: 'GET',
        token,
      });

      return UnreadCountResponseSchema.parse(response);
    } catch (error) {
      console.error('Failed to get unread count:', error);
      throw new NotificationError('Failed to get unread count', 500);
    }
  }

  async markAsRead(notificationId: string): Promise<MarkAsReadResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new NotificationError('No authentication token available', 401);
      }

      const response = await apiRequest<MarkAsReadResponse>(`${this.baseUrl}/${notificationId}/read`, {
        method: 'PUT',
        token,
      });

      return MarkAsReadResponseSchema.parse(response);
    } catch (error) {
      console.error(`Failed to mark notification ${notificationId} as read:`, error);
      throw new NotificationError('Failed to mark notification as read', 500);
    }
  }

  async markAllAsRead(): Promise<MarkAsReadResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new NotificationError('No authentication token available', 401);
      }

      const response = await apiRequest<MarkAsReadResponse>(`${this.baseUrl}/mark-all-read`, {
        method: 'PUT',
        token,
      });

      return MarkAsReadResponseSchema.parse(response);
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
      throw new NotificationError('Failed to mark all notifications as read', 500);
    }
  }

  async deleteNotification(notificationId: string): Promise<MarkAsReadResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new NotificationError('No authentication token available', 401);
      }

      const response = await apiRequest<MarkAsReadResponse>(`${this.baseUrl}/${notificationId}`, {
        method: 'DELETE',
        token,
      });

      return MarkAsReadResponseSchema.parse(response);
    } catch (error) {
      console.error(`Failed to delete notification ${notificationId}:`, error);
      throw new NotificationError('Failed to delete notification', 500);
    }
  }

  setLastPollTime(timestamp: string): void {
    try {
      if (typeof localStorage !== 'undefined') {
        // Validate timestamp before storing
        if (!/^\d+$/.test(timestamp)) {
          console.warn('Invalid timestamp format, not storing:', timestamp);
          return;
        }
        localStorage.setItem('last_notification_poll', timestamp);
      }
    } catch (error) {
      console.warn('Failed to store last poll time:', error);
    }
  }

  getLastPollTime(): string | null {
    try {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('last_notification_poll');
        // Validate stored timestamp
        if (stored && !/^\d+$/.test(stored)) {
          console.warn('Invalid stored timestamp format, clearing:', stored);
          localStorage.removeItem('last_notification_poll');
          return null;
        }
        return stored;
      }
      return null;
    } catch (error) {
      console.warn('Failed to retrieve last poll time:', error);
      return null;
    }
  }

  clearLastPollTime(): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('last_notification_poll');
      }
    } catch (error) {
      console.warn('Failed to clear last poll time:', error);
    }
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;