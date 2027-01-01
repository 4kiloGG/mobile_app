import React, { useState } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  StyleSheet,
  Alert,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router'; 
import{ Typography } from '@/components/primitives/Typography';
import { Card } from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useNotifications } from '@/contexts/NotificationContext';
import { spacing } from '@/theme/spacing';
import { 
  Notification, 
  getNotificationIcon, 
  getPriorityColor,
  NotificationType,
  NotificationPriority 
} from '@/schemas/notifications/notification';
import { formatDistanceToNow } from 'date-fns';
import { notificationPath } from '@/utils/notification-path';

interface NotificationListProps {
  /**
   * Limit number of notifications shown
   */
  limit?: number;
  
  /**
   * Show header with mark all as read
   */
  showHeader?: boolean;
  
  /**
   * Enable pull to refresh
   */
  refreshEnabled?: boolean;
  
  /**
   * Compact mode (smaller items)
   */
  compact?: boolean;
  
  /**
   * Filter by notification type
   */
  filterType?: NotificationType;
  
  /**
   * Custom empty state message
   */
  emptyMessage?: string;
}

export function NotificationList({
  limit,
  showHeader = true,
  refreshEnabled = true,
  compact = false,
  filterType,
  emptyMessage = "No notifications yet",
}: NotificationListProps) {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    isLoading,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  // Filter and limit notifications
  const filteredNotifications = React.useMemo(() => {
    let filtered = notifications;
    
    if (filterType) {
      filtered = filtered.filter(n => n.type === filterType);
    }
    
    if (limit) {
      filtered = filtered.slice(0, limit);
    }
    
    return filtered;
  }, [notifications, filterType, limit]);

  const handleNotificationPress = async (notification: Notification) => {
    // Mark as read if unread
    if (!notification.is_read) {
      await markAsRead(notification.id);
    }
    
    // Handle navigation if action_url exists
    if (notification.action_url) {
      try {
        router.push(notificationPath(notification.action_url) as any);
      } catch (error) {
        console.warn('Failed to navigate to notification URL:', notification.action_url, error);
      }
    }
  };

  const handleMarkAllAsRead = () => {
    if (unreadCount === 0) return;
    
    Alert.alert(
      'Mark All as Read',
      `Mark all ${unreadCount} notifications as read?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Mark All', onPress: markAllAsRead },
      ]
    );
  };

  const handleDeleteNotification = (notification: Notification) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => deleteNotification(notification.id)
        },
      ]
    );
  };

  const renderNotificationItem = ({ item }: { item: Notification }) => (
    <NotificationItem
      notification={item}
      compact={compact}
      onPress={() => handleNotificationPress(item)}
      onDelete={() => handleDeleteNotification(item)}
      onMarkAsRead={() => markAsRead(item.id)}
    />
  );

  const renderHeader = () => {
    if (!showHeader) return null;
    
    return (
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Typography variant="headingSm" style={{ color: colors.charcoal }}>
          Notifications {unreadCount > 0 && `(${unreadCount})`}
        </Typography>
        
        {unreadCount > 0 && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Mark all notifications as read"
            onPress={handleMarkAllAsRead}
            style={[styles.markAllButton, { backgroundColor: colors.primary + '20' }]}
          >
            <Typography variant="bodyXs" style={{ color: colors.primary }}>
              Mark all read
            </Typography>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderEmpty = () => {
    if (isLoading && filteredNotifications.length === 0) {
      return (
        <View style={{ padding: spacing[4] }}>
          <ListSkeleton count={4} />
        </View>
      );
    }

    return (
      <View style={{ flex: 1, paddingVertical: spacing[8] }}>
        <EmptyState
          icon="notifications-outline"
          title="No notifications"
          description={emptyMessage}
        />
      </View>
    );
  };

  if (error) {
    return (
      <Card style={{ margin: spacing[4] }}>
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={24} color={colors.statusError} />
          <Typography variant="bodySm" style={{ color: colors.statusError, marginTop: spacing[2] }}>
            {error}
          </Typography>
          <TouchableOpacity
            onPress={refreshNotifications}
            style={[styles.retryButton, { backgroundColor: colors.statusError }]}
          >
            <Typography variant="bodyXs" style={{ color: colors.surface }}>
              Retry
            </Typography>
          </TouchableOpacity>
        </View>
      </Card>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={filteredNotifications}
        renderItem={renderNotificationItem}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          refreshEnabled ? (
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshNotifications}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
        contentContainerStyle={filteredNotifications.length === 0 ? { flex: 1 } : undefined}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

interface NotificationItemProps {
  notification: Notification;
  compact?: boolean;
  onPress: () => void;
  onDelete: () => void;
  onMarkAsRead: () => void;
}

function NotificationItem({
  notification,
  compact = false,
  onPress,
  onDelete,
  onMarkAsRead,
}: NotificationItemProps) {
  const { colors } = useThemeTokens();
  const [showActions, setShowActions] = useState(false);
  
  const icon = getNotificationIcon(notification.type);
  const priorityColor = getPriorityColor(notification.priority);
  const timeAgo = formatDistanceToNow(new Date(notification.created_at), { addSuffix: true });

  return (
    <Card
      style={[
        styles.notificationCard,
        {
          backgroundColor: notification.is_read ? colors.surface : colors.primary + '20',
          borderLeftColor: priorityColor,
          marginHorizontal: spacing[4],
          marginVertical: spacing[1],
        }
      ]}
    >
      <Pressable
        onPress={onPress}
        onLongPress={() => setShowActions(!showActions)}
        style={[styles.notificationContent, compact && styles.compactContent]}
      >
        {/* Priority indicator */}
        <View style={[styles.priorityIndicator, { backgroundColor: priorityColor }]} />
        
        {/* Content */}
        <View style={styles.contentContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Typography variant="bodySm" style={{ fontSize: 16 }}>
                {icon}
              </Typography>
              <Typography
                variant={compact ? "bodySm" : "bodySm"}
                style={[
                  styles.title,
                  {
                    color: notification.is_read ? colors.primary : colors.primary,
                    fontWeight: notification.is_read ? '500' : '600',
                  }
                ]}
                numberOfLines={1}
              >
                {notification.title}
              </Typography>
            </View>
            
            <View style={styles.metaRow}>
              <Typography variant="bodyXs" style={{ color: colors.textSubtle }}>
                {timeAgo}
              </Typography>
              {!notification.is_read && <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />}
            </View>
          </View>
          
          {/* Message */}
          <Typography
            variant={compact ? "bodySm" : "bodyXs"}
            style={[styles.message, { color: colors.textMuted }]}
            numberOfLines={compact ? 2 : 3}
          >
            {notification.message}
          </Typography>
        </View>
      </Pressable>

      {/* Actions */}
      {showActions && (
        <View style={[styles.actions, { borderTopColor: colors.borderSubtle }]}>
          {!notification.is_read && (
            <TouchableOpacity
              onPress={() => {
                onMarkAsRead();
                setShowActions(false);
              }}
              style={styles.actionButton}
            >
              <Ionicons name="checkmark-circle" size={16} color={colors.primary} />
              <Typography variant="bodySm" style={{ color: colors.primary, marginLeft: spacing[1] }}>
                Mark read
              </Typography>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity
            onPress={() => {
              onDelete();
              setShowActions(false);
            }}
            style={styles.actionButton}
          >
            <Ionicons name="trash" size={16} color={colors.statusError} />
            <Typography variant="bodySm" style={{ color: colors.statusError, marginLeft: spacing[1] }}>
              Delete
            </Typography>
          </TouchableOpacity>
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  markAllButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: 12,
  },
  notificationCard: {
    borderLeftWidth: 3,
    overflow: 'hidden',
  },
  priorityIndicator: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  notificationContent: {
    padding: spacing[3],
  },
  compactContent: {
    padding: spacing[2],
  },
  contentContainer: {
    flex: 1,
    paddingLeft: spacing[2],
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing[1],
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing[2],
  },
  title: {
    marginLeft: spacing[2],
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  unreadDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginLeft: spacing[1],
  },
  message: {
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing[2],
    borderTopWidth: 1,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
  },
  errorContainer: {
    alignItems: 'center',
    padding: spacing[4],
  },
  retryButton: {
    marginTop: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: 8,
  },
});

export default NotificationList;