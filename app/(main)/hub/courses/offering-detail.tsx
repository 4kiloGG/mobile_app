import React, { useCallback, useEffect, useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CourseOfferingDetailScreen() {
  const { offeringId: offeringIdParam } = useLocalSearchParams<{ offeringId?: string }>();
  const { colors, spacing } = useThemeTokens();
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

  const resolvedOfferingId = useMemo(
    () => offeringIdParam ?? offeringId ?? null,
    [offeringId, offeringIdParam],
  );
  const awaitingHydration = !hydrated && !offeringIdParam;
  const horizontalPad = spacing?.[4] ?? 16;

  const handleRefresh = useCallback(() => {
    void refreshOffering();
  }, [refreshOffering]);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  const header = (
    <ProfessionalHeader
      title="Schedule Detail"
      subtitle={offering?.label ?? 'Meeting times & attendance rules'}
      icon="time-outline"
      onBack={() => router.back()}
    />
  );

  if (awaitingHydration || (offeringLoading && !offering)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={2} />
        </View>
      </View>
    );
  }

  if (!resolvedOfferingId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="time-outline"
            title="No schedule selected"
            description="Launch this screen with a schedule identifier to view the summary."
          />
        </View>
      </View>
    );
  }

  if (offeringError && !offering) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={offeringError.message} onRetry={handleRefresh} />
        </View>
      </View>
    );
  }

  if (!offering) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="calendar-outline"
            title="No schedule data"
            description="No schedule data available yet."
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={offeringLoading}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Typography variant="headingSm" style={{ color: colors.charcoal, flex: 1 }}>
              {offering.label ?? 'Course Schedule'}
            </Typography>
            <StatusBadge label={offering.meeting_day} tone="info" />
          </View>
          <Typography variant="bodySmMuted">
            Meeting time: {offering.meeting_time} ({offering.timezone})
          </Typography>
          {offering.cohort ? (
            <Typography variant="bodySmMuted">Cohort: {offering.cohort}</Typography>
          ) : null}
          <Typography variant="bodySmMuted">
            Attendance window: {offering.attendance_window_minutes} min • Release offset:{' '}
            {offering.release_offset_minutes} min
          </Typography>
          {typeof offering.upcoming_week_number === 'number' ? (
            <Typography variant="bodySmMuted">
              Upcoming week: {offering.upcoming_week_number} of {offering.total_weeks}
            </Typography>
          ) : null}
        </Card>

        <Button
          title="Back to overview"
          variant="outline"
          fullWidth
          onPress={() =>
            router.push({
              pathname: '/(main)/hub/courses',
              params: {
                offeringId: resolvedOfferingId ?? undefined,
                courseId: courseId ?? offering.course_id,
              },
            })
          }
        />
      </ScrollView>
    </View>
  );
}
