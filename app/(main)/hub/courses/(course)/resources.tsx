import React from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseRecordings } from '@/hooks/useRecordings';
import { formatCourseContentError } from '@/utils/course-errors';
import ResourceList from '../components/ResourceList';

export default function CourseResourcesTab() {
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const { courseId, resources, hasResources } = useCourseContext();
  const recordings = useCourseRecordings(courseId);
  const horizontalPad = spacing?.[4] ?? 16;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: horizontalPad, gap: 14, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={Boolean(recordings.isFetching && !recordings.isLoading)}
          onRefresh={() => void recordings.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Typography variant="headingSm" style={{ color: colors.charcoal }}>
        Resources
      </Typography>
      <ResourceList resources={resources} title="" emptyMessage={hasResources ? '' : 'No resources published yet.'} />

      <Typography variant="headingSm" style={{ color: colors.charcoal, marginTop: 4 }}>
        Recordings
      </Typography>

      {recordings.isLoading && !recordings.data ? (
        <ListSkeleton count={2} />
      ) : recordings.error && !recordings.data ? (
        <LoadError
          message={formatCourseContentError(recordings.error, 'Failed to load recordings.')}
          onRetry={() => void recordings.refetch()}
        />
      ) : recordings.data?.length === 0 ? (
        <EmptyState
          icon="musical-notes-outline"
          title="No recordings yet"
          description="Class recordings will appear here once published."
        />
      ) : (
        recordings.data?.map(recording => (
          <Card
            key={recording.id}
            padded={false}
            style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}
          >
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={recording.title}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() => router.push({ pathname: '/(main)/hub/recording', params: { id: recording.id } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 64,
                paddingHorizontal: 14,
                paddingVertical: 12,
                gap: 12,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: `${colors.primary}18`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="play-circle-outline" size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                  {recording.title}
                </Typography>
                {recording.session_date ? (
                  <Typography variant="bodySmMuted" style={{ marginTop: 2 }}>
                    {new Date(recording.session_date).toLocaleDateString()}
                  </Typography>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
            </Pressable>
          </Card>
        ))
      )}
    </ScrollView>
  );
}
