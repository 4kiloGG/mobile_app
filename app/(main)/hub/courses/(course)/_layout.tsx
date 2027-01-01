import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter, withLayoutContext } from 'expo-router';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';

import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';

const TopTabs = withLayoutContext(createMaterialTopTabNavigator().Navigator);

export default function CourseTabsLayout() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { title } = useLocalSearchParams<{ title?: string }>();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={title || 'Course'}
        subtitle="Overview, quizzes & recordings"
        icon="book-outline"
        onBack={() => router.back()}
      />
      <TopTabs
        backBehavior="none"
        screenOptions={{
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
            fontSize: 14,
          },
          lazy: true,
          swipeEnabled: true,
        }}
      >
        <TopTabs.Screen name="home" options={{ title: 'Overview' }} />
        <TopTabs.Screen name="resources" options={{ title: 'Resources' }} />
      </TopTabs>
    </View>
  );
}
