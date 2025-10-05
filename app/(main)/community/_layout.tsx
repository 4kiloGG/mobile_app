import React from 'react';
import { Stack } from 'expo-router';

export default function CommunityStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="blog/index" />
      <Stack.Screen name="blog/[slug]" />
      <Stack.Screen name="forum/index" />
      <Stack.Screen name="forum/[id]" />
    </Stack>
  );
}
