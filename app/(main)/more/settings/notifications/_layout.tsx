import { Stack } from 'expo-router';
import React from 'react';

export default function NotificationsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        title: 'Notification Preferences',
      }}
    />
  );
}
