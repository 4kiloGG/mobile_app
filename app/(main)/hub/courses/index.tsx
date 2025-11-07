import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useEffect } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity, ScrollView } from 'react-native';

import { useCourseRecordings } from '@/hooks/useCourseRecordings';
import { useCourseSchedule } from '@/hooks/useCourseSchedule';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import type { CourseRecording } from '@/services/courses';
import { useCourseContext } from '@/contexts/CourseContext';

export default function CourseOverviewScreen() {
  const { courseId, title, offeringId } = useLocalSearchParams<{ courseId?: string; title?: string; offeringId?: string }>();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const {
    courseId: activeCourseId,
    offeringId: activeOfferingId,
    setCourse,
    setOffering,
  } = useCourseContext();

  const resolvedCourseId = courseId ?? activeCourseId ?? null;
  const resolvedOfferingId = offeringId ?? activeOfferingId ?? null;

  const {
    items,
    loading,
    refreshing,
    error,
    refresh,
  } = useCourseRecordings(resolvedCourseId);

  const {
    schedule,
    windowStatus,
    loading: scheduleLoading,
    error: scheduleError,
    refresh: refreshSchedule,
    hasWeeks,
  } = useCourseSchedule(resolvedOfferingId);

  useEffect(() => {
    if (resolvedCourseId && resolvedCourseId !== activeCourseId) {
      setCourse(resolvedCourseId, resolvedOfferingId ?? activeOfferingId ?? null);
    }
  }, [activeCourseId, activeOfferingId, resolvedCourseId, resolvedOfferingId, setCourse]);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== activeOfferingId) {
      setOffering(resolvedOfferingId);
    }
  }, [activeOfferingId, resolvedOfferingId, setOffering]);

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const handleRefreshSchedule = useCallback(() => {
    void refreshSchedule();
  }, [refreshSchedule]);

  const errorMessage = error?.message ?? null;
  const scheduleErrorMessage = scheduleError?.message ?? null;
  const screenTitle = useMemo(() => title ?? 'Course Overview', [title]);
  const isLoading = loading || scheduleLoading;

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, justifyContent: 'center', backgroundColor: colors.bg }}>
        <Text style={{ color: colors.textMuted }}>{errorMessage}</Text>
        <TouchableOpacity
          disabled={refreshing}
          onPress={handleRefresh}
          style={{
            alignSelf: 'flex-start',
            paddingHorizontal: 12,
            paddingVertical: 8,
            borderRadius: 8,
            backgroundColor: colors.accent,
            opacity: refreshing ? 0.6 : 1,
          }}
        >
          <Text style={{ color: colors.bg, fontWeight: '600' }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>{screenTitle}</Text>

      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Weekly Modules</Text>
          <TouchableOpacity
            disabled={!resolvedOfferingId}
            onPress={() => router.push({ pathname: '/(main)/hub/courses/offering-detail', params: { offeringId: resolvedOfferingId ?? undefined } })}
            style={{ opacity: resolvedOfferingId ? 1 : 0.5 }}
          >
            <Text style={{ color: colors.primary }}>View offering</Text>
          </TouchableOpacity>
        </View>

        {!resolvedOfferingId && (
          <Text style={{ color: colors.textMuted }}>
            Select an offering to see weekly modules. This view still works with legacy courses; offering-aware UI is rolling
            out next.
          </Text>
        )}

        {scheduleErrorMessage && resolvedOfferingId && (
          <View style={{ gap: 12, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceAlt }}>
            <Text style={{ color: colors.textMuted }}>{scheduleErrorMessage}</Text>
            <TouchableOpacity
              onPress={handleRefreshSchedule}
              style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
            >
              <Text style={{ color: colors.bg, fontWeight: '600' }}>Retry schedule</Text>
            </TouchableOpacity>
          </View>
        )}

        {resolvedOfferingId && !scheduleErrorMessage && hasWeeks && schedule?.weeks?.length ? (
          <View style={{ gap: 12 }}>
            {schedule.weeks.map(({ week, sessions }) => (
              <Card key={week.id} padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>
                  Week {week.week_number}
                  {week.title ? ` – ${week.title}` : ''}
                </Text>
                {week.notes ? <Text style={{ color: colors.textMuted, marginBottom: 8 }}>{week.notes}</Text> : null}

                {sessions.length ? (
                  sessions.map(({ session, chapter }) => (
                    <TouchableOpacity
                      key={session.id}
                      onPress={() =>
                        router.push({
                          pathname: '/(main)/hub/courses/session-detail',
                          params: { offeringId: resolvedOfferingId ?? undefined, sessionId: session.id, courseId: resolvedCourseId ?? '' },
                        })
                      }
                    >
                      <View style={{ paddingVertical: 8 }}>
                        <Text style={{ color: colors.charcoal, fontWeight: '600' }}>
                          {session.session_title ?? chapter.title}
                        </Text>
                        {session.session_overview ? (
                          <Text style={{ color: colors.textMuted, marginTop: 2 }}>{session.session_overview}</Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={{ color: colors.textMuted }}>No sessions scheduled yet.</Text>
                )}
              </Card>
            ))}
          </View>
        ) : null}

        {resolvedOfferingId && !scheduleErrorMessage && !hasWeeks && (
          <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ color: colors.textMuted }}>
              Weekly modules are not published for this offering yet. Check back once the curriculum is released.
            </Text>
          </Card>
        )}

        {windowStatus && (
          <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>Attendance Window</Text>
            <Text style={{ color: colors.textMuted }}>
              {windowStatus.window_open ? 'Window is open' : 'Window is closed'}
              {windowStatus.window_state ? ` (${windowStatus.window_state})` : ''}
            </Text>
            <Text style={{ color: colors.textMuted, marginTop: 4 }}>
              Opens: {new Date(windowStatus.window_starts_at).toLocaleString()}
            </Text>
            <Text style={{ color: colors.textMuted }}>
              Closes: {new Date(windowStatus.window_ends_at).toLocaleString()}
            </Text>
          </Card>
        )}
      </View>

      <View style={{ gap: 8 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Recent Recordings</Text>
        <FlatList<CourseRecording>
          refreshing={refreshing}
          onRefresh={handleRefresh}
          data={items}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No recordings yet.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() =>
                router.push({ pathname: '/(main)/hub/recording', params: { id: item.id, courseId: resolvedCourseId ?? '' } })
              }
            >
              <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>{item.title}</Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {item.session_date ? new Date(item.session_date).toLocaleDateString() : 'No date'}
                  {' • '}
                  {typeof item.duration_sec === 'number' ? `${Math.round(item.duration_sec / 60)} min` : 'Length unknown'}
                </Text>
              </Card>
            </TouchableOpacity>
          )}
        />
      </View>

      <TouchableOpacity
        disabled={!resolvedOfferingId}
        onPress={() => router.push({ pathname: '/(main)/hub/courses/attendance-history', params: { offeringId: resolvedOfferingId ?? undefined } })}
        style={{
          padding: 12,
          borderRadius: 12,
          backgroundColor: colors.surfaceAlt,
          opacity: resolvedOfferingId ? 1 : 0.5,
        }}
      >
        <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal, marginBottom: 4 }}>Attendance History</Text>
        <Text style={{ color: colors.textMuted }}>
          Review session participation and manual adjustments once offering-aware attendance is fully enabled.
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}
