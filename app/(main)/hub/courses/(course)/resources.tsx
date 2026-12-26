import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseContext } from '@/contexts/CourseContext';
import { useCourseRecordings } from '@/hooks/useRecordings';
import { formatCourseContentError } from '@/utils/course-errors';
import ResourceList from '../components/ResourceList';

export default function CourseResourcesTab() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { courseId, resources, hasResources } = useCourseContext();
  const recordings = useCourseRecordings(courseId);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Resources</Text>
      <ResourceList resources={resources} title="" emptyMessage={hasResources ? '' : 'No resources published yet.'} />

      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Recordings</Text>
      {recordings.error && !recordings.data ? (
        <LoadError
          message={formatCourseContentError(recordings.error, 'Failed to load recordings.')}
          onRetry={() => void recordings.refetch()}
        />
      ) : null}
      {recordings.data?.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No recordings yet.</Text>
      ) : null}
      {recordings.data?.map(recording => (
        <TouchableOpacity
          key={recording.id}
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/(main)/hub/recording', params: { id: recording.id } })}
        >
          <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{recording.title}</Text>
            {recording.session_date ? (
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {new Date(recording.session_date).toLocaleDateString()}
              </Text>
            ) : null}
          </Card>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}
