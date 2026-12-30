import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter, withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { AdminCourseProvider } from '@/contexts/AdminCourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function AdminCourseTabsLayout() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  return (
    <AdminCourseProvider courseId={courseId}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ProfessionalHeader
          title="Manage Course"
          subtitle="Overview, runs, curriculum, enrollments & resources"
          icon="school-outline"
          onBack={() => router.back()}
        />
        <TopTabs
          screenOptions={{
            tabBarScrollEnabled: true,
            tabBarItemStyle: { width: 'auto', paddingHorizontal: 14 },
            tabBarStyle: {
              backgroundColor: colors.bg,
              borderBottomWidth: 1,
              borderBottomColor: colors.borderSubtle,
              elevation: 0,
              shadowOpacity: 0,
            },
            tabBarIndicatorStyle: { backgroundColor: colors.primary, height: 3 },
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.textSubtle,
            tabBarLabelStyle: {
              fontFamily: 'Inter_600SemiBold',
              textTransform: 'none',
              fontSize: 13,
            },
            lazy: true,
            swipeEnabled: true,
          }}
        />
      </View>
    </AdminCourseProvider>
  );
}
