import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MainTabBar from '@/components/navigation/MainTabBar';

// NOTE: Admin tab will be conditionally injected via custom TabBar (state-based) rather than static route here.
export default function MainTabsLayout() {
  const insets = useSafeAreaInsets();
  
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Tabs backBehavior="history" tabBar={(props) => <MainTabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="announcements" options={{ title: 'Announcements' }} />
        <Tabs.Screen name="events" options={{ title: 'Events' }} />
        <Tabs.Screen name="community" options={{ title: 'Community' }} />
        <Tabs.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Tabs.Screen name="hub" options={{ title: 'My Hub' }} />
        <Tabs.Screen name="more" options={{ title: 'More' }} />
        {/* Admin group lives at /(admin); not a child of main tabs. We conditionally render an entry via custom TabBar by detecting route list if needed. */}
      </Tabs>
    </View>
  );
}
