import React from 'react';
import { withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useThemeTokens } from '@/contexts/ThemeContext';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function CourseTabsLayout() {
  const { colors } = useThemeTokens();
  return (
    <TopTabs
      screenOptions={{
        tabBarStyle: { backgroundColor: colors.bg },
        tabBarIndicatorStyle: { backgroundColor: colors.primary },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSubtle,
        lazy: true,
        swipeEnabled: true,
      }}
    >
      <TopTabs.Screen name="home" options={{ title: 'Overview' }} />
      <TopTabs.Screen name="resources" options={{ title: 'Resources' }} />
    </TopTabs>
  );
}
