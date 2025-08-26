import React from 'react';
import { Tabs } from 'expo-router';
import MainTabBar from '../../components/navigation/MainTabBar';

export default function MainTabsLayout() {
  return (
    <Tabs tabBar={(props) => <MainTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="announcements" options={{ title: 'Announcements' }} />
      <Tabs.Screen name="events" options={{ title: 'Events' }} />
      <Tabs.Screen name="community" options={{ title: 'Community' }} />
      <Tabs.Screen name="hub" options={{ title: 'My Hub' }} />
  <Tabs.Screen name="more" options={{ title: 'More' }} />
    </Tabs>
  );
}
