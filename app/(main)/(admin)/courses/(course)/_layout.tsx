import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter, withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { AdminCourseProvider } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { canManageCourses } from '@/utils/staff-access';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function AdminCourseTabsLayout() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const { courseId } = useLocalSearchParams<{ courseId: string }>();

  return (
    <AdminCourseProvider courseId={courseId}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ProfessionalHeader
          title="Manage Course"
          subtitle={canManageCourses(user?.role) ? 'Schedule, runs, curriculum & resources' : 'Attendance QR codes'}
          icon="school-outline"
          onBack={() => router.back()}
        />
        <TopTabs
          backBehavior="none"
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
        >
          <TopTabs.Protected guard={canManageCourses(user?.role)}>
            <TopTabs.Screen name="overview" options={{ title: 'Overview' }} />
            <TopTabs.Screen name="runs" options={{ title: 'Runs' }} />
            <TopTabs.Screen name="curriculum" options={{ title: 'Curriculum' }} />
          </TopTabs.Protected>
          <TopTabs.Screen name="attendance" options={{ title: 'Attendance' }} />
          <TopTabs.Protected guard={canManageCourses(user?.role)}>
            <TopTabs.Screen name="resources" options={{ title: 'Resources' }} />
          </TopTabs.Protected>
          <TopTabs.Protected guard={isAdmin}>
            <TopTabs.Screen name="enrollments" options={{ title: 'Enrollments' }} />
            <TopTabs.Screen name="settings" options={{ title: 'Settings' }} />
          </TopTabs.Protected>
        </TopTabs>
      </View>
    </AdminCourseProvider>
  );
}
