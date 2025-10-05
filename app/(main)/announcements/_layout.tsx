import { Stack } from 'expo-router';

// This nested layout keeps create and detail screens off the tab bar.
export default function AnnouncementsStackLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }} />
  );
}
