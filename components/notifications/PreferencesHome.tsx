import React from 'react';
import { NotificationPreferencesResponse } from '@/schemas/notifications/preferences';
import { preferencesCategories } from '@/utils/notifications/preferencesData';
import { useRouter } from 'expo-router';
import Card from '@/components/primitives/Card';
import { Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { View } from 'react-native';

type Props = {
  preferences: NotificationPreferencesResponse;
};

const PreferencesHome: React.FC<Props> = ({ preferences }) => {
  const router = useRouter();
  return (
    <View style={{ padding: 20 }}>
      <Typography variant="headingLg" style={{ marginBottom: 16 }}>
        Notification Preferences
      </Typography>
      {preferencesCategories.map((cat) => (
        <Pressable
          key={cat.key}
          className="mb-4"
          onPress={() => router.push(`./${cat.children?.[0]?.key || cat.key}`)}
        >
          <Card padded>
            <View>
              <Typography className="font-inter-semibold" style={{ marginBottom: 4 }}>
                {cat.label}
              </Typography>
              {cat.children?.map((child) => {
                const pref = (preferences as any)[child.key];
                const summary = pref
                  ? Object.entries(pref)
                      .filter(([_, v]) => v)
                      .map(([channel]) => channel.charAt(0).toUpperCase() + channel.slice(1))
                      .join(', ') || 'None'
                  : 'None';
                return (
                  <Typography key={child.key} variant="bodySmMuted" style={{ marginLeft: 8 }}>
                    {child.label}: {summary}
                  </Typography>
                );
              })}
            </View>
          </Card>
        </Pressable>
      ))}
    </View>
  );
};

export default PreferencesHome;
