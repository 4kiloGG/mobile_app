import React, { useCallback, useEffect, useState } from 'react';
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
import { getCourseOfferings, getOfferingSchedule } from '@/services/courses';

export default function AdminCourseAttendance() {
  const { colors, spacing } = useThemeTokens();
  const { token, isAdmin } = useAuth();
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
      setSelectedWeekId(wk[0]?.id ?? null);
    } catch (e: any) {
      setScheduleError(e?.message || 'Failed to load offering schedule.');
    } finally {
      setScheduleLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadOfferings();
  }, [loadOfferings]);

  useEffect(() => {
    if (!offeringId) return;
    void loadSchedule(offeringId);
  }, [offeringId, loadSchedule]);

  if (!isAdmin) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad, backgroundColor: colors.bg }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Admin only"
          description="Only administrators can manage course attendance."
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={offeringsLoading && offeringsLoaded}
          onRefresh={() => {
            void loadOfferings();
            if (offeringId) void loadSchedule(offeringId);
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
          description="Create an offering in the Overview tab before taking attendance."
        />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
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
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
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
        <Button
          title="Manual Attendance"
          variant="outline"
          onPress={() => setShowManual(true)}
          disabled={!offeringId}
        />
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
          targetTitle={
            offerings.find(o => o.id === offeringId)?.label ||
            offerings.find(o => o.id === offeringId)?.cohort ||
            offeringId
          }
          token={token}
        />
      )}
      {token && (
        <ManualAttendanceForm
          visible={showManual}
          onClose={() => setShowManual(false)}
          token={token}
          forcedTarget={
            offeringId ? { type: 'offering', id: offeringId, week_id: selectedWeekId || undefined } : undefined
          }
        />
      )}
    </ScrollView>
  );
}
