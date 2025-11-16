import React from 'react';
import { withLayoutContext, useLocalSearchParams } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { AdminCourseProvider } from '@/contexts/AdminCourseContext';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function AdminCourseTabsLayout() {
  const { colors } = useThemeTokens();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  return (
    <AdminCourseProvider courseId={courseId}>
      <TopTabs
        screenOptions={{
          tabBarStyle: { backgroundColor: colors.bg },
          tabBarIndicatorStyle: { backgroundColor: colors.primary, height: 2, borderRadius: 1 },
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSubtle,
          tabBarLabelStyle: { textTransform: 'none', fontSize: 12, fontWeight: '700' },
          tabBarItemStyle: { width: 'auto', paddingHorizontal: 12 },
          tabBarScrollEnabled: true,
          tabBarPressColor: colors.surface,
          lazy: true,
          swipeEnabled: true,
        }}
      />
    </AdminCourseProvider>
  );
}
