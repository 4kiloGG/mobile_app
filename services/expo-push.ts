import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { apiRequest, ApiErrorShape } from '@/services/api/client';
import { 
  DeviceRegistrationRequest, 
  DeviceRegistrationResponse,
  UnregisterDeviceRequest,
  DeviceRegistrationRequestSchema,
  UnregisterDeviceRequestSchema
} from '@/schemas/notifications/notification';

// Configure notification handling behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Error class for push notification errors
class ExpoPushError extends Error {
  constructor(message: string, public status: number = 500) {
    super(message);
    this.name = 'ExpoPushError';
  }
}

// Get auth token function - will be set by auth context
let getAuthToken: (() => string | null) | null = null;

export function setAuthTokenProvider(provider: () => string | null) {
  getAuthToken = provider;
}

class ExpoPushService {
  private baseUrl = '/push';
  private currentToken: string | null = null;
  private isRegistered = false;

  /**
   * Check if push notifications are available on this device
   */
  isPushAvailable(): boolean {
    return Device.isDevice && Platform.OS !== 'web';
  }

  /**
   * Request notification permissions
   */
  async requestPermissions(): Promise<boolean> {
    if (!this.isPushAvailable()) {
      console.log('Push notifications are not available on this device');
      return false;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    
    if (finalStatus !== 'granted') {
      console.log('Push notification permission not granted');
      return false;
    }

    return true;
  }

  /**
   * Get Expo push token
   */
  async getExpoPushToken(): Promise<string | null> {
    try {
      if (!this.isPushAvailable()) {
        return null;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync(
        process.env.EXPO_PUBLIC_PROJECT_ID 
          ? { projectId: process.env.EXPO_PUBLIC_PROJECT_ID }
          : undefined
      );

      this.currentToken = tokenData.data;
      return tokenData.data;
    } catch (error) {
      console.error('Failed to get Expo push token:', error);
      throw new ExpoPushError('Failed to get push token', 500);
    }
  }

  /**
   * Register device token with backend
   */
  async registerDevice(_userId: string): Promise<DeviceRegistrationResponse> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new ExpoPushError('No authentication token available', 401);
      }

      const pushToken = await this.getExpoPushToken();
      if (!pushToken) {
        throw new ExpoPushError('Could not obtain push token', 400);
      }

      const platform = Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';
      const deviceName = Device.deviceName || Device.modelName || 'Unknown Device';

      const requestData: DeviceRegistrationRequest = {
        token: pushToken,
        platform,
        device_name: deviceName,
      };

      const validatedData = DeviceRegistrationRequestSchema.parse(requestData);

      const response = await apiRequest<DeviceRegistrationResponse>(`${this.baseUrl}/register-device`, {
        method: 'POST',
        token,
        body: JSON.stringify(validatedData),
      });

      this.isRegistered = true;
      console.log('Device token registered successfully:', response.message);
      
      return response;
    } catch (error) {
      console.error('Failed to register device token:', error);
      const status = (error as ApiErrorShape)?.status;
      if (status === 401) {
        throw new ExpoPushError('Authentication failed', 401);
      }
      throw new ExpoPushError('Failed to register device token', 500);
    }
  }

  /**
   * Unregister device token from backend
   */
  async unregisterDevice(): Promise<void> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new ExpoPushError('No authentication token available', 401);
      }

      if (!this.currentToken) {
        console.log('No device token to unregister');
        return;
      }

      const requestData: UnregisterDeviceRequest = {
        token: this.currentToken,
      };

      const validatedData = UnregisterDeviceRequestSchema.parse(requestData);

      await apiRequest(`${this.baseUrl}/unregister-device?token=${encodeURIComponent(validatedData.token)}`, {
        method: 'DELETE',
        token,
      });

      this.isRegistered = false;
      this.currentToken = null;
      console.log('Device token unregistered successfully');
    } catch (error) {
      console.error('Failed to unregister device token:', error);
      throw new ExpoPushError('Failed to unregister device token', 500);
    }
  }

  /**
   * Test push notification (admin only)
   */
  async testPushNotification(_userId: string, _title: string, _body: string, _data?: any): Promise<void> {
    try {
      const token = getAuthToken?.();
      if (!token) {
        throw new ExpoPushError('No authentication token available', 401);
      }

      await apiRequest(`${this.baseUrl}/test`, {
        method: 'POST',
        token,
      });

      console.log('Test push notification sent successfully');
    } catch (error) {
      console.error('Failed to send test push notification:', error);
      throw new ExpoPushError('Failed to send test notification', 500);
    }
  }

  /**
   * Get current device token
   */
  getCurrentToken(): string | null {
    return this.currentToken;
  }

  /**
   * Check if device is registered
   */
  getRegistrationStatus(): boolean {
    return this.isRegistered;
  }

  /**
   * Add notification received listener (for foreground notifications)
   */
  addNotificationReceivedListener(listener: (notification: Notifications.Notification) => void) {
    return Notifications.addNotificationReceivedListener(listener);
  }

  /**
   * Add notification response listener (for user interactions)
   */
  addNotificationResponseReceivedListener(listener: (response: Notifications.NotificationResponse) => void) {
    return Notifications.addNotificationResponseReceivedListener(listener);
  }

  /**
   * Remove notification listener
   */
  removeNotificationSubscription(subscription: Notifications.Subscription) {
    Notifications.removeNotificationSubscription(subscription);
  }

  /**
   * Set app badge count (iOS)
   */
  async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.warn('Failed to set badge count:', error);
    }
  }

  /**
   * Get last notification response (for app launch via notification)
   */
  async getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
    return await Notifications.getLastNotificationResponseAsync();
  }

  /**
   * Initialize push notifications for a user
   */
  async initialize(userId: string): Promise<boolean> {
    try {
      console.log('Initializing push notifications for user:', userId);
      
      if (!this.isPushAvailable()) {
        console.log('Push notifications not available, skipping initialization');
        return false;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.log('Push permission denied, skipping registration');
        return false;
      }

      await this.registerDevice(userId);
      console.log('Push notifications initialized successfully');
      return true;
    } catch (error) {
      console.error('Failed to initialize push notifications:', error);
      return false;
    }
  }

  /**
   * Cleanup push notifications on logout
   */
  async cleanup(): Promise<void> {
    try {
      if (this.isRegistered) {
        await this.unregisterDevice();
      }
      this.currentToken = null;
      this.isRegistered = false;
    } catch (error) {
      console.error('Failed to cleanup push notifications:', error);
    }
  }
}

// Export singleton instance
export const expoPushService = new ExpoPushService();
export default expoPushService;