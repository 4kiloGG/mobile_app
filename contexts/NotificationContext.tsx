import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { notificationService, setAuthTokenProvider } from '@/services/notifications';
import { useAuth } from '@/contexts/AuthContext';
import {
  Notification,
  NotificationPollResponse,
  UnreadCountResponse,
} from '@/schemas/notifications/notification';

interface NotificationContextType {
  // State
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  refreshNotifications: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  
  // Polling control
  startPolling: () => void;
  stopPolling: () => void;
  isPolling: boolean;
  
  // Push notification integration
  setBadgeCount: (count: number) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | null>(null);

interface NotificationProviderProps {
  children: React.ReactNode;
  enablePolling?: boolean; // Allow disabling polling for certain screens
}

export function NotificationProvider({ children, enablePolling = true }: NotificationProviderProps) {
  const { token, isAuthenticated, user } = useAuth();
  
  // State
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  
  // Refs for polling control
  const pollingIntervalRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentIntervalMs = useRef<number>(15000); // Default 15 seconds
  const lastPollTimeRef = useRef<string | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  // Set up auth token provider
  useEffect(() => {
    setAuthTokenProvider(() => token);
  }, [token]);

  /**
   * Smart polling function with adaptive intervals
   */
  const pollNotifications = useCallback(async (isInitialLoad = false) => {
    try {
      setError(null);
      if (isInitialLoad) setIsLoading(true);

      // Use incremental polling with 'since' parameter
      const since = lastPollTimeRef.current;
      console.log('Polling with since parameter:', since);
      
      const response: NotificationPollResponse = await notificationService.poll({
        since: since || undefined,
        limit: 20,
      });

      const currentTime = new Date().toISOString();

      if (isInitialLoad || !since) {
        // Initial load - replace all notifications
        setNotifications(response.notifications);
      } else {
        // Incremental update - merge new notifications
        setNotifications(prev => {
          const existingIds = new Set(prev.map(n => n.id));
          const newNotifications = response.notifications.filter(n => !existingIds.has(n.id));
          return [...newNotifications, ...prev];
        });
      }

      // Update state
      setUnreadCount(response.unread_count);
      
      // Update polling interval based on server suggestion
      currentIntervalMs.current = response.suggested_interval ?? 15000;
          
          // Store last poll time for next incremental update (as Unix timestamp)
      const serverTimestamp = Math.floor(response.server_time ?? Date.now());
      const timestampString = serverTimestamp.toString();
      lastPollTimeRef.current = timestampString;
      notificationService.setLastPollTime(timestampString);

    } catch (err) {
      console.error('Failed to poll notifications:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch notifications');
      
      // On auth error, stop polling to prevent infinite recursion
      if (err instanceof Error && (err.message.includes('401') || err.message.includes('Authentication'))) {
        console.warn('Authentication error in notifications - stopping polling');
        stopPolling();
        return;
      }
      
      // On other errors, increase polling interval to avoid hammering the server
      currentIntervalMs.current = Math.min(currentIntervalMs.current * 2, 60000); // Double the interval, max 60s
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Start smart polling with adaptive intervals
   */
  const startPolling = useCallback(() => {
    if (!enablePolling || isPolling || !isAuthenticated || !token) {
      console.log('Not starting polling:', { enablePolling, isPolling, isAuthenticated, hasToken: !!token });
      return;
    }
    
    setIsPolling(true);
    
    // Initial poll
    pollNotifications(true);
    
    // Set up recurring polling
    const scheduleNextPoll = () => {
      pollingIntervalRef.current = setTimeout(() => {
        pollNotifications().finally(() => {
          if (isPolling) {
            scheduleNextPoll(); // Schedule next poll with updated interval
          }
        });
      }, currentIntervalMs.current);
    };
    
    scheduleNextPoll();
  }, [enablePolling, isPolling, pollNotifications]);

  /**
   * Stop polling
   */
  const stopPolling = useCallback(() => {
    setIsPolling(false);
    if (pollingIntervalRef.current) {
      clearTimeout(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
    }
  }, []);

  /**
   * Refresh notifications manually
   */
  const refreshNotifications = useCallback(async () => {
    await pollNotifications(true);
  }, [pollNotifications]);

  /**
   * Mark notification as read
   */
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);
      
      // Update local state immediately for better UX
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId 
            ? { ...n, is_read: true }
            : n
        )
      );
      
      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));
      
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      setError(err instanceof Error ? err.message : 'Failed to mark as read');
    }
  }, []);

  /**
   * Mark all notifications as read
   */
  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      
      // Update local state
      setNotifications(prev => 
        prev.map(n => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
      
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      setError(err instanceof Error ? err.message : 'Failed to mark all as read');
    }
  }, []);

  /**
   * Delete notification
   */
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationService.deleteNotification(notificationId);
      
      // Update local state
      const wasUnread = notifications.find(n => n.id === notificationId)?.is_read === false;
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      
      if (wasUnread) {
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
      
    } catch (err) {
      console.error('Failed to delete notification:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete notification');
    }
  }, [notifications]);

  /**
   * Handle app state changes for background refresh
   */
  useEffect(() => {
    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      const wasBackground = appStateRef.current === 'background';
      const isActive = nextAppState === 'active';
      
      if (wasBackground && isActive && enablePolling) {
        // App came to foreground - refresh notifications
        console.log('App came to foreground, refreshing notifications');
        pollNotifications();
      }
      
      appStateRef.current = nextAppState;
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription?.remove();
    };
  }, [enablePolling, pollNotifications]);

  /**
   * Start/stop polling based on enablePolling prop and authentication
   */
  useEffect(() => {
    if (enablePolling && isAuthenticated && token) {
      startPolling();
    } else {
      stopPolling();
    }
    if (!isAuthenticated || !token) {
      setNotifications([]);
      setUnreadCount(0);
      setError(null);
      lastPollTimeRef.current = null;
      notificationService.clearLastPollTime();
    }
    
    return () => {
      stopPolling();
    };
  }, [enablePolling, isAuthenticated, token, user?.id, startPolling, stopPolling]);

  /**
   * Initialize last poll time from storage
   */
  useEffect(() => {
    // Clear any bad data first
    notificationService.clearLastPollTime();
    lastPollTimeRef.current = null;
    console.log('Reset notification polling state');
  }, []);

  /**
   * Set badge count (integrates with Expo Push notifications)
   */
  const setBadgeCount = useCallback(async (count: number): Promise<void> => {
    try {
      // Try to access expo notifications through a dynamic import to avoid dependency issues
      const { expoPushService } = await import('@/services/expo-push');
      await expoPushService.setBadgeCount(count);
    } catch (error) {
      // Silently fail if expo push service is not available
      console.warn('Failed to set badge count:', error);
    }
  }, []);

  /**
   * Update badge count when unread count changes
   */
  useEffect(() => {
    setBadgeCount(unreadCount);
  }, [unreadCount, setBadgeCount]);

  const contextValue: NotificationContextType = {
    // State
    notifications,
    unreadCount,
    isLoading,
    error,
    
    // Actions
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    
    // Polling control
    startPolling,
    stopPolling,
    isPolling,
    
    // Push notification integration
    setBadgeCount,
  };

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
    </NotificationContext.Provider>
  );
}

/**
 * Custom hook to use notification context
 */
export function useNotifications(): NotificationContextType {
  const context = useContext(NotificationContext);
  
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  
  return context;
}

/**
 * Hook to get only unread count (for performance in components that only need badge count)
 */
export function useUnreadCount(): number {
  const { unreadCount } = useNotifications();
  return unreadCount;
}

export default NotificationContext;