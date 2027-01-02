import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getCourseOfferings } from '@/services/courses';
import AttendanceWindowCard from '../components/AttendanceWindowCard';
import OfferingSummaryCard from '../components/OfferingSummaryCard';
import { WeekBrowser } from '../components/WeekBrowser';
import type { WeekBrowserResourceSelection } from '../components/WeekBrowser';

export default function CourseHomeTab() {
  const {
    courseId: courseIdParam,
    title,
    offeringId: offeringIdParam,
  } = useLocalSearchParams<{ courseId?: string; title?: string; offeringId?: string }>();
  const { colors, spacing } = useThemeTokens();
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
  } = useCourseContext();

  const resolvedCourseId = courseIdParam ?? activeCourseId ?? null;
  const resolvedOfferingId = offeringIdParam ?? activeOfferingId ?? null;
  const awaitingHydration = !hydrated && !offeringIdParam;
  const horizontalPad = spacing?.[4] ?? 16;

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

  const [hasNoOfferings, setHasNoOfferings] = useState(false);

  // With exactly one schedule there is nothing to choose, so it is selected for the student.
  const findOffering = useCallback(async () => {
    if (!token || !resolvedCourseId || resolvedOfferingId) return;
    try {
      const list = await getCourseOfferings(resolvedCourseId, token, { mine: true });
      setHasNoOfferings(list.length === 0);
      if (list.length === 1) setOffering(list[0].id);
    } catch (e) {
      console.warn('[CourseHomeTab] auto-select offering failed:', (e as any)?.message ?? e);
    }
  }, [resolvedCourseId, resolvedOfferingId, setOffering, token]);

  const triedAutoSelectRef = useRef(false);
  useEffect(() => {
    if (triedAutoSelectRef.current || !token || !resolvedCourseId || resolvedOfferingId) return;
    triedAutoSelectRef.current = true;
    void findOffering();
  }, [findOffering, resolvedCourseId, resolvedOfferingId, token]);

  const handleRefreshSchedule = useCallback(() => {
    void refreshSchedule();
    void findOffering();
  }, [findOffering, refreshSchedule]);

  const handleSessionPress = useCallback((sessionId: string) => {
    if (!resolvedOfferingId) return;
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

  const scheduleErrorMessage = scheduleError?.message ?? null;
  const screenTitle = useMemo(() => title ?? 'Course Overview', [title]);
  const isLoading = scheduleLoading || offeringLoading;

  if (awaitingHydration || (isLoading && !offering && !hasWeeks)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, padding: horizontalPad }}>
        <ListSkeleton count={3} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: horizontalPad, gap: 16, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isLoading}
          onRefresh={handleRefreshSchedule}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Typography variant="headingMd" style={{ color: colors.charcoal }}>
        {screenTitle}
      </Typography>

      <View style={{ gap: 16 }}>
        {resolvedOfferingId && offering ? <OfferingSummaryCard offering={offering} /> : null}

        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              Weekly Modules
            </Typography>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="View schedule detail"
              hitSlop={8}
              disabled={!resolvedOfferingId}
              onPress={() =>
                router.push({
                  pathname: '/(main)/hub/courses/offering-detail',
                  params: { offeringId: resolvedOfferingId ?? undefined },
                })
              }
              style={{ opacity: resolvedOfferingId ? 1 : 0.5 }}
            >
              <Typography variant="bodySm" style={{ color: colors.primary, fontFamily: 'Inter_600SemiBold' }}>
                View schedule detail
              </Typography>
            </Pressable>
          </View>

          {!resolvedOfferingId ? (
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 10 }}>
              <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                {hasNoOfferings ? 'No class times yet' : 'Choose your class time'}
              </Typography>
              <Typography variant="bodySmMuted">
                {hasNoOfferings
                  ? 'The staff have not added class times for this course yet. Pull down to check again.'
                  : 'This course is taught at more than one time. Choose yours to see its weeks.'}
              </Typography>
              {hasNoOfferings ? null : (
                <View style={{ alignSelf: 'flex-start' }}>
                  <Button
                    title="Choose class time"
                    size="sm"
                    onPress={() =>
                      router.push({
                        pathname: '/(main)/hub/courses/offering-picker',
                        params: { courseId: resolvedCourseId ?? undefined },
                      })
                    }
                  />
                </View>
              )}
            </Card>
          ) : null}

          {scheduleErrorMessage && resolvedOfferingId ? (
            <LoadError message={scheduleErrorMessage} onRetry={handleRefreshSchedule} />
          ) : null}

          {resolvedOfferingId && !scheduleErrorMessage ? (
            hasWeeks ? (
              <WeekBrowser
                modules={weeklyModules}
                onSessionPress={handleSessionPress}
                onResourcePress={handleModuleResourcePress}
                onQuizPress={weekId => router.push({ pathname: '/(main)/hub/courses/quiz', params: { weekId } })}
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
          runId={offering?.run_id ?? null}
          weekNumber={windowStatus?.week?.week.week_number ?? null}
        />
      </View>

      {resolvedOfferingId ? (
        <Card padded={false} style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel="Open attendance history"
            android_ripple={{ color: colors.surfacePressed }}
            onPress={() =>
              router.push({
                pathname: '/(main)/hub/courses/attendance-history',
                params: { offeringId: resolvedOfferingId ?? undefined },
              })
            }
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              minHeight: 68,
              paddingHorizontal: 16,
              paddingVertical: 14,
              gap: 14,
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
              <Ionicons name="calendar-outline" size={20} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                Attendance History
              </Typography>
              <Typography variant="bodySmMuted" style={{ marginTop: 2 }}>
                Review your past attendance records for this course.
              </Typography>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
          </Pressable>
        </Card>
      ) : null}
    </ScrollView>
  );
}
