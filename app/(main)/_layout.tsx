import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import MainTabBar from '@/components/navigation/MainTabBar';
import { useThemeTokens } from '@/contexts/ThemeContext';

// NOTE: Admin tab will be conditionally injected via custom TabBar (state-based) rather than static route here.
export default function MainTabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors } = useThemeTokens();
  // The strip under the status bar is drawn here, so screens inside have no top inset left to add.
  const screenInsets = React.useMemo(() => ({ ...insets, top: 0 }), [insets]);

  return (
    <View style={{ flex: 1, paddingTop: insets.top, backgroundColor: colors.bg }}>
      <SafeAreaInsetsContext.Provider value={screenInsets}>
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
      </SafeAreaInsetsContext.Provider>
    </View>
  );
}
