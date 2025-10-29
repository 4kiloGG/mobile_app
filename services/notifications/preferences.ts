import { apiGet, apiPost, apiDelete, apiPut } from '@/services/api/client';
import {
  NotificationPreferencesResponse,
  NotificationPreferencesUpdate,
  UserNotificationSummary,
  NotificationPreferencesResponseSchema,
  UserNotificationSummarySchema,
} from '@/schemas/notifications/preferences';

class NotificationPreferencesService {
  private baseUrl = '/notifications/preferences';

  async getPreferences(): Promise<NotificationPreferencesResponse> {
    const response = await apiGet<NotificationPreferencesResponse>(`${this.baseUrl}/`);
    return NotificationPreferencesResponseSchema.parse(response);
  }

  async updatePreferences(update: NotificationPreferencesUpdate): Promise<NotificationPreferencesResponse> {
    const response = await apiPut<NotificationPreferencesResponse>(`${this.baseUrl}/`, update);
    return NotificationPreferencesResponseSchema.parse(response);
  }

  async getSummary(): Promise<UserNotificationSummary> {
    const response = await apiGet<UserNotificationSummary>(`${this.baseUrl}/summary`);
    return UserNotificationSummarySchema.parse(response);
  }

  async resetToDefaults(): Promise<NotificationPreferencesResponse> {
    const response = await apiPost<NotificationPreferencesResponse>(`${this.baseUrl}/reset`);
    return NotificationPreferencesResponseSchema.parse(response);
  }

  async deleteAllPreferences(): Promise<void> {
    await apiDelete<void>(`${this.baseUrl}/`);
  }
}

export const notificationPreferencesService = new NotificationPreferencesService();
export default notificationPreferencesService;
