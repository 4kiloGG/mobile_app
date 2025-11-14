import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseContext } from '@/contexts/CourseContext';
import ResourceList from '../components/ResourceList';

export default function CourseResourcesTab() {
  const { colors } = useThemeTokens();
  const { resources, hasResources } = useCourseContext();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Resources</Text>
      <ResourceList resources={resources} title="" emptyMessage={hasResources ? '' : 'No resources published yet.'} />
    </ScrollView>
  );
}
