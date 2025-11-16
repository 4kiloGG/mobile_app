import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useEffect, useRef } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseContext } from '@/contexts/CourseContext';
import type { CourseResourceItem } from '@/contexts/CourseContext';
import Card from '@/components/primitives/Card';
import OfferingSummaryCard from '../components/OfferingSummaryCard';
import AttendanceWindowCard from '../components/AttendanceWindowCard';
import { WeekBrowser } from '../components/WeekBrowser';
import type { WeekBrowserResourceSelection } from '../components/WeekBrowser';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseOfferings } from '@/services/courses';

export default function CourseHomeTab() {
  const {
    courseId: courseIdParam,
    title,
    offeringId: offeringIdParam,
  } = useLocalSearchParams<{ courseId?: string; title?: string; offeringId?: string }>();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { token } = useAuth();
  const {
    courseId: activeCourseId,
    offeringId: activeOfferingId,
    setCourse,
    setOffering,
    hydrated,
    offering,
    offeringLoading,
    scheduleLoading,
    scheduleError,
    refreshSchedule,
    windowStatus,
    windowStatusSummary,
    windowStatusRange,
    weeklyModules,
    hasWeeks,
  // resources, // moved to Resources tab exclusively
  // hasResources,
  } = useCourseContext();

  const resolvedCourseId = courseIdParam ?? activeCourseId ?? null;
  const resolvedOfferingId = offeringIdParam ?? activeOfferingId ?? null;
  const awaitingHydration = !hydrated && !offeringIdParam;

  useEffect(() => {
    if (resolvedCourseId && resolvedCourseId !== activeCourseId) {
      setCourse(resolvedCourseId);
    }
  }, [activeCourseId, resolvedCourseId, setCourse]);

  useEffect(() => {
    if (resolvedOfferingId && resolvedOfferingId !== activeOfferingId) {
      setOffering(resolvedOfferingId);
    }
  }, [activeOfferingId, resolvedOfferingId, setOffering]);

  const handleRefreshSchedule = useCallback(() => {
    void refreshSchedule();
  }, [refreshSchedule]);

  // Auto-select offering if there is exactly one for the course and none is selected
  const triedAutoSelectRef = useRef(false);
  useEffect(() => {
    const attemptAutoSelect = async () => {
      if (triedAutoSelectRef.current) return;
      if (!token || !resolvedCourseId || resolvedOfferingId) return;
      triedAutoSelectRef.current = true;
      try {
        const list = await getCourseOfferings(resolvedCourseId, token);
        if (Array.isArray(list) && list.length === 1) {
          setOffering(list[0].id);
        }
      } catch (e) {
        // soft-fail: keep UI as-is
        console.warn('[CourseHomeTab] auto-select offering failed:', (e as any)?.message ?? e);
      }
    };
    void attemptAutoSelect();
  }, [resolvedCourseId, resolvedOfferingId, setOffering, token]);

  const handleSessionPress = useCallback((sessionId: string) => {
    if (!resolvedOfferingId) {
      return;
    }

    router.push({
      pathname: '/(main)/hub/courses/session-detail',
      params: { offeringId: resolvedOfferingId, sessionId, courseId: resolvedCourseId ?? '' },
    });
  }, [resolvedCourseId, resolvedOfferingId, router]);

  const handleModuleResourcePress = useCallback((selection: WeekBrowserResourceSelection) => {
    router.push({
      pathname: '/(main)/hub/courses/resource-detail',
      params: {
        offeringId: resolvedOfferingId ?? undefined,
        courseId: resolvedCourseId ?? undefined,
        resourceId: selection.resourceId,
      },
    });
  }, [resolvedCourseId, resolvedOfferingId, router]);

  const handleWeekQuizPress = useCallback((payload: { weekId: string; quizId: string; weekNumber: number }) => {
    router.push({
      pathname: '/(main)/hub/courses/week-quiz',
      params: {
        weekId: payload.weekId,
        quizId: payload.quizId,
        weekNumber: String(payload.weekNumber),
        offeringId: resolvedOfferingId ?? undefined,
        courseId: resolvedCourseId ?? undefined,
      },
    });
  }, [resolvedCourseId, resolvedOfferingId, router]);

  const scheduleErrorMessage = scheduleError?.message ?? null;
  const screenTitle = useMemo(() => title ?? 'Course Overview', [title]);
  const isLoading = scheduleLoading || offeringLoading;

  if (awaitingHydration) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 16 }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>{screenTitle}</Text>

      <View style={{ gap: 16 }}>
        {resolvedOfferingId && offering ? <OfferingSummaryCard offering={offering} /> : null}

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal }}>Weekly Modules</Text>
            <TouchableOpacity
              disabled={!resolvedOfferingId}
              onPress={() => router.push({ pathname: '/(main)/hub/courses/offering-detail', params: { offeringId: resolvedOfferingId ?? undefined } })}
              style={{ opacity: resolvedOfferingId ? 1 : 0.5 }}
            >
              <Text style={{ color: colors.primary }}>View schedule detail</Text>
            </TouchableOpacity>
          </View>

          {!resolvedOfferingId ? (
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 6 }}>No schedule selected</Text>
              <Text style={{ color: colors.textMuted, marginBottom: 8 }}>
                This course doesn't have an active schedule selected in the new weekly flow. Select one to view weekly modules.
              </Text>
              <TouchableOpacity
                onPress={() => router.push({ pathname: '/(main)/hub/courses/offering-picker', params: { courseId: resolvedCourseId ?? undefined } })}
                style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
              >
                <Text style={{ color: colors.bg, fontWeight: '600' }}>Select schedule</Text>
              </TouchableOpacity>
            </Card>
          ) : null}

          {scheduleErrorMessage && resolvedOfferingId ? (
            <View style={{ gap: 12, padding: 12, borderRadius: 12, backgroundColor: colors.surfaceAlt }}>
              <Text style={{ color: colors.textMuted }}>{scheduleErrorMessage}</Text>
              <TouchableOpacity
                onPress={handleRefreshSchedule}
                style={{ alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}
              >
                <Text style={{ color: colors.bg, fontWeight: '600' }}>Retry schedule</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {resolvedOfferingId && !scheduleErrorMessage ? (
            hasWeeks ? (
              <WeekBrowser
                modules={weeklyModules}
                onSessionPress={handleSessionPress}
                onResourcePress={handleModuleResourcePress}
                onQuizPress={handleWeekQuizPress}
                isolateActiveWeek
              />
            ) : (
              <WeekBrowser modules={[]} emptyMessage="Weekly modules are not published for this course yet." />
            )
          ) : null}
        </View>

        <AttendanceWindowCard
          status={windowStatus}
          summary={windowStatusSummary}
          range={windowStatusRange}
          offeringId={resolvedOfferingId}
          weekId={windowStatus?.week?.week.id ?? null}
        />
      </View>

      {resolvedOfferingId ? (
        <TouchableOpacity
          onPress={() => router.push({ pathname: '/(main)/hub/courses/attendance-history', params: { offeringId: resolvedOfferingId ?? undefined } })}
          style={{
            padding: 12,
            borderRadius: 12,
            backgroundColor: colors.surfaceAlt,
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: '600', color: colors.charcoal, marginBottom: 4 }}>Attendance History</Text>
          <Text style={{ color: colors.textMuted }}>
              Review session participation and manual adjustments once the unified attendance flow is fully enabled.
          </Text>
        </TouchableOpacity>
      ) : null}
    </ScrollView>
  );
}
