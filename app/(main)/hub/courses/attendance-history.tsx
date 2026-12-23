import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View, Text, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseContext } from '@/contexts/CourseContext';
import AttendanceWindowCard from './components/AttendanceWindowCard';
import WeeklyModulesList from './components/WeeklyModulesList';

export default function CourseAttendanceHistoryScreen() {
  const { offeringId: offeringIdParam } = useLocalSearchParams<{ offeringId?: string }>();
  const { colors } = useThemeTokens();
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

  const resolvedOfferingId = useMemo(() => offeringIdParam ?? offeringId ?? null, [offeringId, offeringIdParam]);
  const awaitingHydration = !hydrated && !offeringIdParam;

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
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>
        <Text style={{ color: colors.textMuted }}>Provide a schedule identifier to review attendance activity.</Text>
      </View>
    );
  }

  if (scheduleLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (scheduleError) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>
        <Text style={{ color: colors.textMuted }}>{scheduleError.message}</Text>
        <TouchableOpacity
          onPress={() => void refreshSchedule()}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
        >
          <Text style={{ color: colors.bg, fontWeight: '600' }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>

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
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Sessions</Text>
        <WeeklyModulesList modules={weeklyModules} emptyMessage="No curriculum data yet for this course." />
      </View>
    </ScrollView>
  );
}
