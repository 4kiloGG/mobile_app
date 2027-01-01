import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { NotificationList } from '@/components/composite/NotificationList';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useNotifications } from '@/contexts/NotificationContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function NotificationsScreen() {
  const { colors } = useThemeTokens();
  const { unreadCount, markAllAsRead } = useNotifications();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Notifications"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        icon="notifications-outline"
        onBack={() => router.back()}
        rightActions={
          unreadCount > 0 ? (
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications as read"
              hitSlop={8}
              onPress={() => void markAllAsRead()}
              style={({ pressed }) => ({
                minHeight: 36,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 18,
                backgroundColor: pressed ? 'rgba(255,255,255,0.32)' : 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              })}
            >
              <Typography
                variant="bodyXs"
                style={{ color: '#FFFFFF', fontFamily: 'Inter_600SemiBold' }}
              >
                Mark all read
              </Typography>
            </Pressable>
          ) : undefined
        }
      />

      <NotificationList
        showHeader={false}
        refreshEnabled={true}
      />
    </View>
  );
}
