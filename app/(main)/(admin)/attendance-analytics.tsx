import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type {
  AttendanceOverview,
  RunAttendanceAnalytics,
} from '@/schemas/attendance-analytics';
import {
  getAttendanceOverview,
  getRunAttendanceAnalytics,
} from '@/services/attendance-analytics';
import { ethiopianYear, formatMemberIdentity } from '@/utils/ethiopian-calendar';

function formatRate(rate?: number | null): string {
  return typeof rate === 'number' ? `${rate}%` : '—';
}

function rateTone(rate?: number | null): 'success' | 'warning' | 'danger' | 'neutral' {
  if (typeof rate !== 'number') return 'neutral';
  if (rate >= 75) return 'success';
  if (rate >= 50) return 'warning';
  return 'danger';
}

export default function AdminAttendanceAnalyticsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [ecYearInput, setEcYearInput] = useState(String(ethiopianYear()));
  const [batchInput, setBatchInput] = useState('');
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [runDetail, setRunDetail] = useState<RunAttendanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const ecYear = Number(ecYearInput.trim()) || undefined;
      const batchYear = batchInput.trim() ? Number(batchInput.trim()) : undefined;
      const res = await getAttendanceOverview(token, { ec_year: ecYear, batch_year: batchYear });
      setOverview(res);
      setRunDetail(null);
    } catch (e: any) {
      setError(e?.message || 'Failed to load attendance analytics');
    } finally {
      setLoading(false);
    }
  }, [token, ecYearInput, batchInput]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleOpenRun = async (runId: string) => {
    if (!token) return;
    setDetailLoading(true);
    try {
      const detail = await getRunAttendanceAnalytics(token, runId);
      setRunDetail(detail);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load run details');
    } finally {
      setDetailLoading(false);
    }
  };

  const inputStyle = {
    flex: 1,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    backgroundColor: colors.surfaceAlt,
    color: colors.charcoal,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Attendance Analytics"
        subtitle="Course & event attendance breakdown"
        icon="bar-chart-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && Boolean(overview)}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              accessibilityLabel="Ethiopian calendar year"
              placeholder="E.C. year"
              placeholderTextColor={colors.textMuted}
              value={ecYearInput}
              onChangeText={setEcYearInput}
              keyboardType="number-pad"
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Batch year filter"
              placeholder="Batch (optional)"
              placeholderTextColor={colors.textMuted}
              value={batchInput}
              onChangeText={setBatchInput}
              keyboardType="number-pad"
              style={inputStyle}
            />
          </View>
          <Button title="Apply Filter" onPress={() => void load()} />
        </Card>

        {loading && !overview ? (
          <ListSkeleton count={3} />
        ) : error && !overview ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : overview ? (
          <>
            <Card padded style={{ gap: 6 }}>
              <Typography variant="headingSm">Course Attendance Overview</Typography>
              <Typography variant="bodySmMuted">
                Active students: {overview.active_student_count} · Runs: {overview.course_totals.total_runs} · Registrations: {overview.course_totals.total_registrations}
              </Typography>
              <Typography variant="bodySmMuted">
                Held weeks: {overview.course_totals.total_held_weeks} · Check-ins: {overview.course_totals.total_checkins}
              </Typography>
              {overview.course_runs.map(run => (
                <Pressable
                  key={run.run_id}
                  accessibilityRole="button"
                  accessibilityLabel={`View breakdown for ${run.course_title || run.course_id}`}
                  onPress={() => void handleOpenRun(run.run_id)}
                  style={{
                    paddingTop: 10,
                    paddingBottom: 6,
                    borderTopWidth: 1,
                    borderTopColor: colors.borderSubtle,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Typography variant="body">{run.course_title || run.course_id}</Typography>
                    <Typography variant="bodySmMuted">
                      {run.batch_year != null ? `Batch ${run.batch_year}` : 'All batches'} · {run.registered_count} registered · {run.total_checkins} check-ins ({formatRate(run.average_attendance_rate_pct)})
                    </Typography>
                  </View>
                  <StatusBadge
                    label={formatRate(run.average_attendance_rate_pct)}
                    tone={rateTone(run.average_attendance_rate_pct)}
                  />
                </Pressable>
              ))}
            </Card>

            {detailLoading ? <ListSkeleton count={2} /> : null}
            {runDetail ? (
              <Card padded style={{ gap: 8 }}>
                <Typography variant="headingSm">
                  {runDetail.course_title || runDetail.course_id} — Breakdown
                </Typography>
                <Typography variant="bodySmMuted">
                  {runDetail.registered_count} registered · {runDetail.held_weeks} held weeks · {formatRate(runDetail.average_attendance_rate_pct)}
                </Typography>
                {runDetail.weeks.map(w => (
                  <Typography key={w.week_number} variant="bodySm">
                    Week {w.week_number}{w.title ? ` (${w.title})` : ''}: {w.present_count}/{w.registered_count} ({formatRate(w.attendance_rate_pct)})
                  </Typography>
                ))}
                {runDetail.students.map(s => (
                  <View key={s.student_id} style={{ paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                    <Typography variant="body">{s.student_name || s.student_id}</Typography>
                    <Typography variant="bodySmMuted">
                      {formatMemberIdentity(s.member_id, s.batch_year, null)} · {s.present_count}/{s.held_count} ({formatRate(s.attendance_rate_pct)})
                    </Typography>
                  </View>
                ))}
              </Card>
            ) : null}

            <Card padded style={{ gap: 6 }}>
              <Typography variant="headingSm">Events Attendance Overview</Typography>
              <Typography variant="bodySmMuted">
                Events: {overview.event_totals.total_events} · Check-ins: {overview.event_totals.total_checkins}
              </Typography>
              {overview.events.map(ev => (
                <View key={ev.event_id} style={{ paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                  <Typography variant="body">{ev.title || ev.event_id}</Typography>
                  <Typography variant="bodySmMuted">
                    {[ev.event_type_name, `${ev.attendee_count} attendees`].filter(Boolean).join(' · ')}
                  </Typography>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
