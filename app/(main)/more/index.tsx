import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import Card from '@/components/primitives/Card';
import { NotificationBadge } from '@/components/primitives/NotificationBadge';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { isStaffRole } from '@/utils/staff-access';

interface MenuItem {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
  badge?: boolean;
  accent?: string;
}

export default function MoreScreen() {
  const { colors, spacing } = useThemeTokens();
  const { user, isAdmin } = useAuth();
  const router = useRouter();
  const canOpenAdmin = isStaffRole(user?.role);

  const items: MenuItem[] = [
    ...(canOpenAdmin
      ? [
          {
            key: 'admin',
            title: 'Admin Dashboard',
            subtitle: isAdmin ? 'Approvals, courses, families, events & reports' : 'Courses and attendance',
            icon: 'shield-checkmark-outline' as const,
            route: '/(main)/(admin)',
            accent: colors.statusError,
          },
        ]
      : []),
    {
      key: 'announcements',
      title: 'Announcements',
      subtitle: 'Fellowship news and official updates',
      icon: 'megaphone-outline',
      route: '/(main)/announcements',
    },
    {
      key: 'notifications',
      title: 'Notifications',
      subtitle: 'Alerts, replies, and reminders',
      icon: 'notifications-outline',
      route: '/(main)/notifications',
      badge: true,
    },
    {
      key: 'resources',
      title: 'Resource Library',
      subtitle: 'Academic files, spiritual readings, and chants',
      icon: 'library-outline',
      route: '/(main)/more/resources',
    },
    {
      key: 'settings',
      title: 'Settings',
      subtitle: 'Profile, theme, Telegram, & notification preferences',
      icon: 'settings-outline',
      route: '/(main)/more/settings',
    },
    ...(__DEV__
      ? [
          {
            key: 'push-test',
            title: 'Push Notification Test',
            subtitle: 'Developer diagnostics for Expo push delivery',
            icon: 'bug-outline' as const,
            route: '/(main)/more/push-test',
          },
        ]
      : []),
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="More"
        subtitle="Announcements, notifications, library & settings"
        icon="grid-outline"
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing[4],
          gap: spacing[3],
          paddingBottom: 112,
        }}
        showsVerticalScrollIndicator={false}
      >
        {items.map(item => (
          <Card key={item.key} padded={false} style={{ overflow: 'hidden' }}>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}. ${item.subtitle}`}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() => router.push(item.route as any)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 68,
                paddingHorizontal: 16,
                paddingVertical: 12,
                gap: 14,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: (item.accent ?? colors.primary) + '18',
                }}
              >
                <Ionicons name={item.icon} size={22} color={item.accent ?? colors.primary} />
                {item.badge ? (
                  <NotificationBadge
                    size="small"
                    position="top-right"
                    style={{ position: 'absolute', top: -2, right: -2 }}
                  />
                ) : null}
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Typography
                  variant="bodyMd"
                  style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
                >
                  {item.title}
                </Typography>
                <Typography variant="bodySmMuted" numberOfLines={2}>
                  {item.subtitle}
                </Typography>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
