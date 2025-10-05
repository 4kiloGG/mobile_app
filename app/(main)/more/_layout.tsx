import React from 'react';
import { Stack } from 'expo-router';

export default function MoreStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
        <Stack.Screen name="settings/index" />
        <Stack.Screen name="resources/index" />
    </Stack>
  );
}
