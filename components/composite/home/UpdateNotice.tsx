import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import React from 'react';
import { Alert, Linking, Platform, View } from 'react-native';

import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getLatestAppVersion, isNewerVersion } from '@/services/app-version';
import { contentKeys } from '@/services/cache/keys-content';

/** The APK comes from Telegram, so nothing updates it automatically: say when a newer one is out. */
export function UpdateNotice() {
  const { colors } = useThemeTokens();
  const current = Constants.expoConfig?.version;
  const { data } = useQuery({
    queryKey: contentKeys.home.appVersion(),
    queryFn: getLatestAppVersion,
    enabled: Platform.OS === 'android' && Boolean(current),
  });
  const latest = data?.latest_version;
  const link = data?.download_url;
  if (!current || !latest || !isNewerVersion(latest, current)) return null;

  return (
    <View style={{ paddingHorizontal: 20, paddingBottom: 16 }}>
      <Card padded style={{ gap: 8, borderWidth: 1, borderColor: colors.primary }}>
        <Typography variant="headingSm">A new version is out</Typography>
        <Typography variant="bodySmMuted">
          You have {current}. Install {latest} over it; you stay signed in.
        </Typography>
        {link ? (
          <Button
            title="Get the update"
            onPress={() => {
              Linking.openURL(link).catch(() =>
                Alert.alert('Could not open the link', 'Look for the new version in the Telegram group.'),
              );
            }}
          />
        ) : (
          <Typography variant="bodySm">Look for it in the Telegram group.</Typography>
        )}
      </Card>
    </View>
  );
}
