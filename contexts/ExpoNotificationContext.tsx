import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { expoPushService, setAuthTokenProvider } from '@/services/expo-push';
import { useAuth } from '@/contexts/AuthContext';
import { ExpoPushNotificationData, ExpoPushNotificationDataSchema } from '@/schemas/notifications/notification';
import { notificationPath } from '@/utils/notification-path';

interface ExpoNotificationContextType {
  // Push notification state
  isInitialized: boolean;
  hasPermission: boolean;
  isRegistered: boolean;
  deviceToken: string | null;
  
  // Actions
  initialize: () => Promise<boolean>;
  cleanup: () => Promise<void>;
  requestPermissions: () => Promise<boolean>;
  registerDevice: () => Promise<boolean>;
  unregisterDevice: () => Promise<void>;
  testPushNotification: (title: string, body: string, data?: any) => Promise<void>;
  setBadgeCount: (count: number) => Promise<void>;
}

const ExpoNotificationContext = createContext<ExpoNotificationContextType | null>(null);

interface ExpoNotificationProviderProps {
  children: React.ReactNode;
}

export function ExpoNotificationProvider({ children }: ExpoNotificationProviderProps) {
  const { user, token, isAuthenticated } = useAuth();
  
  // State
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasPermission, setHasPermission] = useState(false);
  const [isRegistered, setIsRegistered] = useState(false);
  const [deviceToken, setDeviceToken] = useState<string | null>(null);
  
  // Refs for notification listeners
  const notificationListener = useRef<Notifications.EventSubscription | undefined>(undefined);
  const responseListener = useRef<Notifications.EventSubscription | undefined>(undefined);

  /**
   * Setup auth token provider for expo push service
   */
  useEffect(() => {
    setAuthTokenProvider(() => token);
  }, [token]);

  /**
   * Request push notification permissions
   */
  const requestPermissions = useCallback(async (): Promise<boolean> => {
    try {
      const granted = await expoPushService.requestPermissions();
      setHasPermission(granted);
      return granted;
    } catch (error) {
      console.error('Failed to request push permissions:', error);
      setHasPermission(false);
      return false;
    }
  }, []);

  /**
   * Register device with backend
   */
  const registerDevice = useCallback(async (): Promise<boolean> => {
    try {
      if (!user?.id || !isAuthenticated) {
        console.log('Cannot register device: user not authenticated');
        return false;
      }

      const response = await expoPushService.registerDevice(user.id);
      setIsRegistered(true);
      setDeviceToken(expoPushService.getCurrentToken());
      
      console.log('Device registered successfully:', response.message);
      return true;
    } catch (error) {
      console.error('Failed to register device:', error);
      setIsRegistered(false);
      return false;
    }
  }, [user?.id, isAuthenticated]);

  /**
   * Unregister device from backend
   */
  const unregisterDevice = useCallback(async (): Promise<void> => {
    try {
      await expoPushService.unregisterDevice();
      setIsRegistered(false);
      setDeviceToken(null);
      console.log('Device unregistered successfully');
    } catch (error) {
      console.error('Failed to unregister device:', error);
    }
  }, []);

  /**
   * Test push notification (admin only)
   */
  const testPushNotification = useCallback(async (title: string, body: string, data?: any): Promise<void> => {
    try {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }
      
      await expoPushService.testPushNotification(user.id, title, body, data);
      console.log('Test push notification sent');
    } catch (error) {
      console.error('Failed to send test push notification:', error);
      throw error;
    }
  }, [user?.id]);

  /**
   * Set app badge count
   */
  const setBadgeCount = useCallback(async (count: number): Promise<void> => {
    try {
      await expoPushService.setBadgeCount(count);
    } catch (error) {
      console.error('Failed to set badge count:', error);
    }
  }, []);

  /**
   * Handle incoming notification (foreground)
   */
  const handleNotificationReceived = useCallback((notification: Notifications.Notification) => {
    console.log('📱 Notification received (foreground):', notification);
    
    // Parse notification data
    try {
      const data = ExpoPushNotificationDataSchema.parse(notification.request.content.data || {});
      console.log('Parsed notification data:', data);
      
      // You can trigger additional actions here, like:
      // - Update in-app notification list
      // - Show custom UI
      // - Play custom sounds
      
    } catch (error) {
      console.error('Failed to parse notification data:', error);
    }
  }, []);

  /**
   * Handle notification interaction (user tapped)
   */
  const handleNotificationResponse = useCallback((response: Notifications.NotificationResponse) => {
    console.log('📱 Notification response received:', response);
    
    try {
      const data = ExpoPushNotificationDataSchema.parse(response.notification.request.content.data || {});
      console.log('Parsed notification response data:', data);
      
      // Handle navigation based on action_url or type
      if (data.action_url) {
        console.log('Navigating to:', data.action_url);
        // Parse the action_url and navigate appropriately
        // This could be a deep link like '/announcements/123' or '/events/456'
        router.push(notificationPath(data.action_url) as any);
      } else {
        // Default navigation based on type
        switch (data.type) {
          case 'account':
            router.push('/(main)/more');
            break;
          case 'announcement':
            router.push('/(main)/announcements');
            break;
          case 'course':
            router.push('/(main)/hub');
            break;
          case 'security':
            router.push('/(main)/more/settings'); // should be /(main)/more/security
            break;
          case 'blog':
          case 'blog_comment':
          case 'forum_comment':
          case 'social':
            router.push('/(main)/community');
            break;
          default:
            router.push('/(main)');
            break;
        }
      }
      
      // Mark notification as read if we have the notification_id
      if (data.notification_id) {
        // This would typically trigger the existing notification context
        // to mark the notification as read
        console.log('Should mark notification as read:', data.notification_id);
      }
      
    } catch (error) {
      console.error('Failed to parse notification response data:', error);
    }
  }, []);

  /**
   * Initialize push notifications
   */
  const initialize = useCallback(async (): Promise<boolean> => {
    try {
      console.log('🚀 Initializing Expo push notifications...');
      
      if (!expoPushService.isPushAvailable()) {
        console.log('Push notifications not available on this device');
        setIsInitialized(true); // Mark as initialized even if not available
        return false;
      }

      if (!user?.id || !isAuthenticated) {
        console.log('Cannot initialize push notifications: user not authenticated');
        return false;
      }

      // Request permissions
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        console.log('Push notification permissions denied');
        setIsInitialized(true);
        return false;
      }

      // Register device
      const registered = await registerDevice();
      if (!registered) {
        console.log('Failed to register device');
        setIsInitialized(true);
        return false;
      }

      // Set up notification listeners
      notificationListener.current = expoPushService.addNotificationReceivedListener(handleNotificationReceived);
      responseListener.current = expoPushService.addNotificationResponseReceivedListener(handleNotificationResponse);

      // Check if app was opened by a notification
      const lastNotificationResponse = await expoPushService.getLastNotificationResponse();
      if (lastNotificationResponse) {
        console.log('App opened via notification:', lastNotificationResponse);
        handleNotificationResponse(lastNotificationResponse);
      }

      setIsInitialized(true);
      console.log('✅ Push notifications initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize push notifications:', error);
      setIsInitialized(true); // Mark as initialized to prevent retry loops
      return false;
    }
  }, [user?.id, isAuthenticated, requestPermissions, registerDevice, handleNotificationReceived, handleNotificationResponse]);

  /**
   * Cleanup push notifications
   */
  const cleanup = useCallback(async (): Promise<void> => {
    try {
      console.log('🧹 Cleaning up push notifications...');
      
      // Remove listeners
      if (notificationListener.current) {
        expoPushService.removeNotificationSubscription(notificationListener.current);
        notificationListener.current = undefined;
      }
      
      if (responseListener.current) {
        expoPushService.removeNotificationSubscription(responseListener.current);
        responseListener.current = undefined;
      }

      // Unregister device if registered
      if (isRegistered) {
        await unregisterDevice();
      }

      // Reset state
      setIsInitialized(false);
      setHasPermission(false);
      setIsRegistered(false);
      setDeviceToken(null);
      
      console.log('✅ Push notifications cleaned up');
    } catch (error) {
      console.error('❌ Failed to cleanup push notifications:', error);
    }
  }, [isRegistered, unregisterDevice]);

  /**
   * Initialize push notifications when user is authenticated
   */
  useEffect(() => {
    if (isAuthenticated && user?.id && !isInitialized) {
      initialize();
    } else if (!isAuthenticated && isInitialized) {
      cleanup();
    }
  }, [isAuthenticated, user?.id, isInitialized, initialize, cleanup]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      if (notificationListener.current) {
        expoPushService.removeNotificationSubscription(notificationListener.current);
      }
      if (responseListener.current) {
        expoPushService.removeNotificationSubscription(responseListener.current);
      }
    };
  }, []);

  /**
   * Handle app state changes
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active' && isInitialized && isAuthenticated) {
        // App came to foreground, could refresh notification state
        console.log('App became active, push notifications ready');
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, [isInitialized, isAuthenticated]);

  const contextValue: ExpoNotificationContextType = {
    // State
    isInitialized,
    hasPermission,
    isRegistered,
    deviceToken,
    
    // Actions
    initialize,
    cleanup,
    requestPermissions,
    registerDevice,
    unregisterDevice,
    testPushNotification,
    setBadgeCount,
  };

  return (
    <ExpoNotificationContext.Provider value={contextValue}>
      {children}
    </ExpoNotificationContext.Provider>
  );
}

/**
 * Hook to use Expo notification context
 */
export function useExpoNotifications() {
  const context = useContext(ExpoNotificationContext);
  if (!context) {
    throw new Error('useExpoNotifications must be used within an ExpoNotificationProvider');
  }
  return context;
}

export default ExpoNotificationProvider;