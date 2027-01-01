import React, { createContext, useContext, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { notificationService, setAuthTokenProvider } from '@/services/notifications';
import { useAuth } from '@/contexts/AuthContext';
import {
  Notification,
  NotificationPollResponse,
} from '@/schemas/notifications/notification';

/** Hundreds of phones share one small server, and push already brings urgent news at once. */
const MIN_POLL_MS = 60_000;
const MAX_POLL_MS = 5 * 60_000;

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

  /** Whose notifications these are. A reply for an earlier sign-in is dropped. */
  const account = isAuthenticated && token ? user?.id ?? 'signed-in' : null;
  const accountRef = useRef<string | null>(null);
  const intervalMs = useRef(MIN_POLL_MS);
  const lastPollTimeRef = useRef<string | null>(null);

  // Set up auth token provider
  useEffect(() => {
    setAuthTokenProvider(() => token);
  }, [token]);

  /** `full` reloads the list; otherwise only what arrived since the last poll is added. Returns false to stop polling. */
  const pollNotifications = useCallback(async (full: boolean): Promise<boolean> => {
    const forAccount = accountRef.current;
    if (!forAccount) return false;
    const since = full ? null : lastPollTimeRef.current;
    if (full) setIsLoading(true);
    try {
      const response: NotificationPollResponse = await notificationService.poll({ since: since ?? undefined, limit: 20 });
      if (accountRef.current !== forAccount) return false;

      setNotifications(prev => {
        if (!since) return response.notifications;
        const known = new Set(prev.map(n => n.id));
        return [...response.notifications.filter(n => !known.has(n.id)), ...prev];
      });
      setUnreadCount(response.unread_count);
      setError(null);
      intervalMs.current = Math.max(response.suggested_interval ?? 0, MIN_POLL_MS);
      lastPollTimeRef.current = Math.floor(response.server_time ?? Date.now()).toString();
      return true;
    } catch (err) {
      if (accountRef.current !== forAccount) return false;
      const message = err instanceof Error ? err.message : 'Failed to fetch notifications';
      // A failed background check keeps the list on screen; only a load the person is waiting for shows the error.
      if (full) setError(message);
      intervalMs.current = Math.min(intervalMs.current * 2, MAX_POLL_MS);
      return !(message.includes('401') || message.includes('Authentication'));
    } finally {
      if (full && accountRef.current === forAccount) setIsLoading(false);
    }
  }, []);

  /** Load on sign-in, then check for new ones while the app is open. */
  useEffect(() => {
    accountRef.current = account;
    lastPollTimeRef.current = null;
    intervalMs.current = MIN_POLL_MS;
    setNotifications([]);
    setUnreadCount(0);
    setError(null);
    setIsLoading(false);
    if (!enablePolling || !account) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;
    const poll = async (full: boolean) => {
      clearTimeout(timer);
      const goOn = await pollNotifications(full);
      clearTimeout(timer);
      if (goOn && !stopped) timer = setTimeout(() => { if (AppState.currentState !== 'background') void poll(false); }, intervalMs.current);
    };
    void poll(true);

    let previous: AppStateStatus = AppState.currentState;
    const subscription = AppState.addEventListener('change', next => {
      if (previous === 'background' && next === 'active') void poll(false);
      previous = next;
    });
    return () => {
      stopped = true;
      accountRef.current = null;
      clearTimeout(timer);
      subscription?.remove();
    };
  }, [account, enablePolling, pollNotifications]);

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