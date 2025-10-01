import React from 'react';
import { Stack } from 'expo-router';

export default function ResourcesStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="academic/index" />
      <Stack.Screen name="academic/new" />
    <Stack.Screen name="academic/[id]" />
    <Stack.Screen name="academic/[id]/edit" />
      <Stack.Screen name="spiritual/index" />
      <Stack.Screen name="spiritual/new" />
    <Stack.Screen name="spiritual/[id]" />
    <Stack.Screen name="spiritual/[id]/edit" />
      <Stack.Screen name="songs/index" />
      <Stack.Screen name="songs/new" />
    <Stack.Screen name="songs/[id]" />
    <Stack.Screen name="songs/[id]/edit" />
    </Stack>
  );
}
