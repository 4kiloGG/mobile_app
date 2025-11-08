import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import { useCourseContext } from '@/contexts/CourseContext';

export default function CourseOfferingDetailScreen() {
  const { offeringId: offeringIdParam } = useLocalSearchParams<{ offeringId?: string }>();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const {
    courseId,
    offeringId,
    setOffering,
    offering,
    offeringLoading,
    offeringError,
    refreshOffering,
    hydrated,
  } = useCourseContext();

  const resolvedOfferingId = useMemo(() => offeringIdParam ?? offeringId ?? null, [offeringId, offeringIdParam]);
  const awaitingHydration = !hydrated && !offeringIdParam;

  const handleRefresh = useCallback(() => {
    void refreshOffering();
  }, [refreshOffering]);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  if (awaitingHydration) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!resolvedOfferingId) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Schedule Detail</Text>
        <Text style={{ color: colors.textMuted }}>Launch this screen with a schedule identifier to view the summary.</Text>
      </View>
    );
  }

  if (offeringLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (offeringError) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Schedule Detail</Text>
        <Text style={{ color: colors.textMuted }}>{offeringError.message}</Text>
        <TouchableOpacity
          onPress={handleRefresh}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
        >
          <Text style={{ color: colors.bg, fontWeight: '600' }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!offering) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Schedule Detail</Text>
        <Text style={{ color: colors.textMuted }}>No schedule data available yet.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 16, backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Schedule Detail</Text>

      <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
  <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>{offering.label ?? 'Course Schedule'}</Text>
        <Text style={{ color: colors.textMuted }}>
          Meeting day: {offering.meeting_day} • {offering.meeting_time} ({offering.timezone})
        </Text>
        {offering.cohort ? (
          <Text style={{ color: colors.textMuted, marginTop: 4 }}>Cohort: {offering.cohort}</Text>
        ) : null}
        <Text style={{ color: colors.textMuted, marginTop: 4 }}>
          Attendance window: {offering.attendance_window_minutes} min • Release offset: {offering.release_offset_minutes} min
        </Text>
        {typeof offering.upcoming_week_number === 'number' ? (
          <Text style={{ color: colors.textMuted, marginTop: 4 }}>
            Upcoming week: {offering.upcoming_week_number} of {offering.total_weeks}
          </Text>
        ) : null}
      </Card>

      <TouchableOpacity
        onPress={() => router.push({ pathname: '/(main)/hub/courses', params: { offeringId: resolvedOfferingId ?? undefined, courseId: courseId ?? offering.course_id } })}
        style={{ alignSelf: 'flex-start' }}
      >
        <Text style={{ color: colors.primary }}>Back to overview</Text>
      </TouchableOpacity>
    </View>
  );
}
