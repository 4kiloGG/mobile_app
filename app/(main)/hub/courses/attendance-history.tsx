import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { View, Text, ActivityIndicator, ScrollView } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseSchedule } from '@/hooks/useCourseSchedule';
import { useCourseContext } from '@/contexts/CourseContext';

export default function CourseAttendanceHistoryScreen() {
  const { offeringId: offeringIdParam } = useLocalSearchParams<{ offeringId?: string }>();
  const { colors } = useThemeTokens();
  const { offeringId, setOffering } = useCourseContext();

  const resolvedOfferingId = useMemo(() => offeringIdParam ?? offeringId ?? null, [offeringId, offeringIdParam]);

  const {
    schedule,
    windowStatus,
    loading,
    error,
  } = useCourseSchedule(resolvedOfferingId);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== offeringId) {
      setOffering(resolvedOfferingId);
    }
  }, [offeringId, resolvedOfferingId, setOffering]);

  if (!resolvedOfferingId) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>
        <Text style={{ color: colors.textMuted }}>Provide an offering id to review attendance activity.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>
        <Text style={{ color: colors.textMuted }}>{error.message}</Text>
      </View>
    );
  }

  const weeks = schedule?.weeks ?? [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Attendance History</Text>

      {windowStatus ? (
        <View style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.borderSubtle, gap: 4 }}>
          <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Current Window</Text>
          <Text style={{ color: colors.textMuted }}>
            {windowStatus.window_open ? 'Attendance window is open.' : 'Attendance window is closed.'}
            {windowStatus.window_state ? ` (${windowStatus.window_state})` : ''}
          </Text>
          <Text style={{ color: colors.textMuted }}>
            Opens: {new Date(windowStatus.window_starts_at).toLocaleString()}
          </Text>
          <Text style={{ color: colors.textMuted }}>
            Closes: {new Date(windowStatus.window_ends_at).toLocaleString()}
          </Text>
        </View>
      ) : null}

      <View style={{ gap: 12 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Sessions</Text>
        {weeks.length ? (
          weeks.map(({ week, sessions }) => (
            <View key={week.id} style={{ borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 12, padding: 12, gap: 8 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                Week {week.week_number}
                {week.title ? ` – ${week.title}` : ''}
              </Text>
              {sessions.length ? (
                sessions.map(({ session }) => (
                  <View key={session.id} style={{ paddingVertical: 6 }}>
                    <Text style={{ color: colors.charcoal }}>{session.session_title ?? `Session ${session.sequence_in_week}`}</Text>
                    <Text style={{ color: colors.textMuted, marginTop: 2 }}>
                      {session.session_overview ?? 'Overview unavailable.'}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={{ color: colors.textMuted }}>No sessions scheduled.</Text>
              )}
            </View>
          ))
        ) : (
          <Text style={{ color: colors.textMuted }}>No curriculum data yet for this offering.</Text>
        )}
      </View>
    </ScrollView>
  );
}
