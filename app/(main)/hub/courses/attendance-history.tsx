import React, { useEffect, useMemo } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import AttendanceWindowCard from './components/AttendanceWindowCard';
import WeeklyModulesList from './components/WeeklyModulesList';

export default function CourseAttendanceHistoryScreen() {
  const { offeringId: offeringIdParam } = useLocalSearchParams<{ offeringId?: string }>();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const {
    offering,
    offeringId,
    setOffering,
    hydrated,
    scheduleLoading,
    scheduleError,
    refreshSchedule,
    windowStatus,
    weeklyModules,
    windowStatusSummary,
    windowStatusRange,
  } = useCourseContext();

  const resolvedOfferingId = useMemo(
    () => offeringIdParam ?? offeringId ?? null,
    [offeringId, offeringIdParam],
  );
  const awaitingHydration = !hydrated && !offeringIdParam;
  const horizontalPad = spacing?.[4] ?? 16;

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  const header = (
    <ProfessionalHeader
      title="Attendance History"
      subtitle="Course sessions & attendance window"
      icon="checkmark-done-outline"
      onBack={() => router.back()}
    />
  );

  if (awaitingHydration || (scheduleLoading && weeklyModules.length === 0)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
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
            icon="calendar-outline"
            title="No schedule selected"
            description="Provide a schedule identifier to review attendance activity."
          />
        </View>
      </View>
    );
  }

  if (scheduleError && weeklyModules.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={scheduleError.message} onRetry={() => void refreshSchedule()} />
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
            refreshing={scheduleLoading}
            onRefresh={() => void refreshSchedule()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <AttendanceWindowCard
          status={windowStatus}
          summary={windowStatusSummary}
          range={windowStatusRange}
          offeringId={resolvedOfferingId}
          weekId={windowStatus?.week?.week.id ?? null}
          runId={offering?.run_id ?? null}
          weekNumber={windowStatus?.week?.week.week_number ?? null}
        />

        <View style={{ gap: 12 }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>
            Sessions
          </Typography>
          <WeeklyModulesList
            modules={weeklyModules}
            emptyMessage="No curriculum data yet for this course."
          />
        </View>
      </ScrollView>
    </View>
  );
}
