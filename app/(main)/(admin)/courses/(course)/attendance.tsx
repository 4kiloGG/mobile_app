import { useFocusEffect } from '@react-navigation/native';
import { useQueryClient } from '@tanstack/react-query';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import AttendanceRecordList from '@/components/composite/attendance/AttendanceRecordList';
import { LoadError } from '@/components/composite/LoadError';
import ManualAttendanceForm from '@/components/ManualAttendanceForm';
import Button from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import QRCodeGenerator from '@/components/QRCodeGenerator';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { invalidateAttendanceCaches } from '@/services/cache/invalidate-attendance';
import { getCourseOfferings, getOfferingSchedule } from '@/services/courses';
import { canManageCourses, isStaffRole } from '@/utils/staff-access';

export default function AdminCourseAttendance() {
  const { colors, spacing } = useThemeTokens();
  const { token, isAdmin, user } = useAuth();
  // QR moderators can show the QR code, but the backend keeps the weekly schedule from them.
  const canSeeSchedule = canManageCourses(user?.role);
  const { courseId } = useAdminCourse();
  const [offerings, setOfferings] = useState<any[]>([]);
  const [offeringsLoading, setOfferingsLoading] = useState(false);
  const [offeringsLoaded, setOfferingsLoaded] = useState(false);
  const [offeringsError, setOfferingsError] = useState<string | null>(null);
  const [offeringId, setOfferingId] = useState<string | null>(null);
  const [weeks, setWeeks] = useState<Array<{ id: string; week_number: number }>>([]);
  const [selectedWeekId, setSelectedWeekId] = useState<string | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showManual, setShowManual] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const queryClient = useQueryClient();
  const loadOfferings = useCallback(async () => {
    if (!token || !courseId) return;
    setOfferingsLoading(true);
    setOfferingsError(null);
    try {
      const list = await getCourseOfferings(courseId, token);
      setOfferings(list || []);
      setOfferingsLoaded(true);
      if (list?.length) {
        setOfferingId(prev => (prev && list.some((o: any) => o.id === prev) ? prev : list[0].id));
      } else {
        setOfferingId(null);
      }
    } catch (e: any) {
      setOfferingsError(e?.message || 'Failed to load offerings.');
    } finally {
      setOfferingsLoading(false);
    }
  }, [token, courseId]);

  const loadSchedule = useCallback(async (targetOfferingId: string) => {
    if (!token) return;
    setScheduleLoading(true);
    setScheduleError(null);
    try {
      const resp = await getOfferingSchedule(targetOfferingId, token);
      const wk = (resp.weeks || []).map(w => ({ id: w.week.id, week_number: w.week.week_number }));
      setWeeks(wk);
      setSelectedWeekId(prev => (prev && wk.some((w: { id: string }) => w.id === prev) ? prev : wk[0]?.id ?? null));
    } catch (e: any) {
      setScheduleError(e?.message || 'Failed to load offering schedule.');
    } finally {
      setScheduleLoading(false);
    }
  }, [token]);

  // The tabs stay open side by side, so each one reloads when opened: another tab may have changed this.
  useFocusEffect(useCallback(() => {
    void loadOfferings();
  }, [loadOfferings]));

  useFocusEffect(useCallback(() => {
    if (!offeringId || !canSeeSchedule) return;
    void loadSchedule(offeringId);
  }, [offeringId, loadSchedule, canSeeSchedule]));

  const offering = offerings.find(o => o.id === offeringId);
  const offeringName: string = offering?.label || offering?.cohort || 'This offering';
  const selectedWeek = weeks.find(w => w.id === selectedWeekId);

  if (!isStaffRole(user?.role)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad, backgroundColor: colors.bg }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Restricted"
          description="Only staff can manage course attendance."
        />
      </View>
    );
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={offeringsLoading && offeringsLoaded}
          onRefresh={() => {
            void invalidateAttendanceCaches(queryClient);
            void loadOfferings();
            if (offeringId && canSeeSchedule) void loadSchedule(offeringId);
          }}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
    >
      <Typography variant="headingSm" style={{ color: colors.charcoal }}>
        Attendance
      </Typography>
      <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
        Offering
      </Typography>

      {offeringsLoading && !offeringsLoaded ? (
        <ListSkeleton count={2} />
      ) : offeringsError && !offeringsLoaded ? (
        <LoadError message={offeringsError} onRetry={() => void loadOfferings()} />
      ) : offerings.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No offerings yet"
          description={
            canSeeSchedule
              ? 'Create an offering in the Overview tab before taking attendance.'
              : 'An admin or course manager needs to add an offering to this course first.'
          }
        />
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {offerings.map(o => {
            const active = o.id === offeringId;
            return (
              <Pressable
                key={o.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setOfferingId(o.id)}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingVertical: 6,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.borderSubtle,
                  backgroundColor: active ? colors.primary : colors.surface,
                }}
              >
                <Typography
                  variant="bodySm"
                  style={{
                    color: active ? colors.primaryContrast : colors.charcoal,
                    fontFamily: 'Inter_600SemiBold',
                  }}
                >
                  {o.code || o.label || o.id.slice(0, 6)}
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      {offeringId && weeks.length > 0 ? (
        <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {weeks.map(w => {
            const active = w.id === selectedWeekId;
            return (
              <Pressable
                key={w.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setSelectedWeekId(w.id)}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingVertical: 6,
                  paddingHorizontal: 14,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: active ? colors.primary : colors.borderSubtle,
                  backgroundColor: active ? colors.primary : colors.surface,
                }}
              >
                <Typography
                  variant="bodySm"
                  style={{
                    color: active ? colors.primaryContrast : colors.charcoal,
                    fontFamily: 'Inter_600SemiBold',
                  }}
                >
                  Week {w.week_number}
                </Typography>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {offeringId ? (
          <Button title="Generate Offering QR" variant="outline" onPress={() => setShowQR(true)} />
        ) : null}
        {/* Marking by hand needs the student list, which only admins can read. */}
        {isAdmin ? (
          <Button
            title="Manual Attendance"
            variant="outline"
            onPress={() => setShowManual(true)}
            disabled={!offeringId}
          />
        ) : null}
      </View>

      {scheduleLoading ? (
        <ListSkeleton count={2} />
      ) : scheduleError && offeringId ? (
        <LoadError message={scheduleError} onRetry={() => void loadSchedule(offeringId)} />
      ) : null}

      {token && offeringId && selectedWeekId ? (
        <AttendanceRecordList
          params={{ course_offering_id: offeringId, week_id: selectedWeekId }}
          title="Attendance records"
        />
      ) : null}

      {token && offeringId && (
        <QRCodeGenerator
          visible={showQR}
          onClose={() => setShowQR(false)}
          targetType="offering"
          targetId={offeringId}
          targetTitle={offeringName}
          token={token}
        />
      )}
      {token && (
        <ManualAttendanceForm
          visible={showManual}
          onClose={() => setShowManual(false)}
          token={token}
          forcedTarget={
            offeringId
              ? {
                  type: 'offering',
                  id: offeringId,
                  week_id: selectedWeekId || undefined,
                  title: [offeringName, selectedWeek && `Week ${selectedWeek.week_number}`].filter(Boolean).join(' · '),
                }
              : undefined
          }
        />
      )}
    </ScrollView>
  );
}
