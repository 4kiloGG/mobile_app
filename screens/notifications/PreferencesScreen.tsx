import React from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type {
  ChannelSettings,
  NotificationChannel,
  NotificationPreferences,
  NotificationType,
} from '@/schemas/notifications/preferences';
import { getNotificationPreferences, updateNotificationPreferences } from '@/services/notifications/preferences';
import { errorMessage } from '@/utils/error-message';

const CATEGORIES: { type: NotificationType; label: string; description: string }[] = [
  { type: 'announcements', label: 'Announcements', description: 'Fellowship news and official updates' },
  { type: 'event_reminders', label: 'Event reminders', description: 'New events and reminders before they start' },
  { type: 'course_updates', label: 'Course updates', description: 'Invitations and changes to your courses' },
  { type: 'account_updates', label: 'Account updates', description: 'Approvals and decisions on your requests' },
  { type: 'security_alerts', label: 'Security alerts', description: 'Sign-in and password activity' },
  { type: 'blog_updates', label: 'Blog posts', description: 'New posts on the blog' },
  { type: 'blog_comments', label: 'Blog comments', description: 'Replies on blog posts' },
  { type: 'forum_comments', label: 'Forum replies', description: 'Replies to your discussions' },
];

const CHANNELS: { channel: NotificationChannel; label: string }[] = [
  { channel: 'in_app', label: 'In the app' },
  { channel: 'push', label: 'Push' },
  { channel: 'email', label: 'Email' },
];

const QUERY_KEY = ['notifications', 'preferences'] as const;

export default function PreferencesScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();

  const { data, error, isPending, refetch } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () => getNotificationPreferences(token!),
    enabled: Boolean(token),
  });

  const save = useMutation({
    mutationFn: (update: NotificationPreferences) => updateNotificationPreferences(token!, update),
    onSuccess: saved => client.setQueryData(QUERY_KEY, saved),
    onError: err => Alert.alert('Not saved', errorMessage(err, 'Your change could not be saved.')),
  });

  // Show the switch in its new position while the change is being saved.
  const settingsFor = (type: NotificationType): ChannelSettings | undefined =>
    (save.isPending ? save.variables[type] : undefined) ?? data?.[type];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Notification Preferences"
        subtitle="Choose what reaches you, and how"
        icon="notifications-outline"
        onBack={() => router.back()}
      />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 112, gap: 12 }}>
        {data ? (
          CATEGORIES.map(({ type, label, description }) => {
            const settings = settingsFor(type);
            if (!settings) return null;
            return (
              <Card key={type} padded>
                <Typography variant="headingSm">{label}</Typography>
                <Typography variant="bodySmMuted" style={{ marginBottom: 8 }}>{description}</Typography>
                {CHANNELS.map(({ channel, label: channelLabel }) => (
                  <View
                    key={channel}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}
                  >
                    <Typography variant="bodySm">{channelLabel}</Typography>
                    <Switch
                      accessibilityLabel={`${label}: ${channelLabel}`}
                      value={settings[channel]}
                      disabled={save.isPending}
                      onValueChange={on => save.mutate({ [type]: { ...settings, [channel]: on } })}
                    />
                  </View>
                ))}
              </Card>
            );
          })
        ) : error ? (
          <LoadError
            message={errorMessage(error, 'Failed to load your notification preferences.')}
            onRetry={() => void refetch()}
          />
        ) : isPending ? (
          <ListSkeleton count={4} />
        ) : null}
      </ScrollView>
    </View>
  );
}
