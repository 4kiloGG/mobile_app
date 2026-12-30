import React from 'react';
import { View } from 'react-native';
import { Stack, useRouter } from 'expo-router';

import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function NotFoundScreen() {
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();

  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: spacing?.[6] ?? 24,
          backgroundColor: colors.bg,
        }}
      >
        <EmptyState
          icon="compass-outline"
          title="Screen not found"
          description="The page you're looking for doesn't exist."
          action={
            <Button
              title="Go to home screen"
              variant="solid"
              onPress={() => router.replace('/')}
            />
          }
        />
      </View>
    </>
  );
}
