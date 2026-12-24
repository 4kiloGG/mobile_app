import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import {
  getAttendanceOverview,
  getRunAttendanceAnalytics,
} from '@/services/attendance-analytics';
import type {
  AttendanceOverview,
  RunAttendanceAnalytics,
} from '@/schemas/attendance-analytics';
import { ethiopianYear, formatMemberIdentity } from '@/utils/ethiopian-calendar';

function formatRate(rate?: number | null): string {
  return typeof rate === 'number' ? `${rate}%` : '—';
}

export default function AdminAttendanceAnalyticsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [ecYearInput, setEcYearInput] = useState(String(ethiopianYear()));
  const [batchInput, setBatchInput] = useState('');
  const [overview, setOverview] = useState<AttendanceOverview | null>(null);
  const [runDetail, setRunDetail] = useState<RunAttendanceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const ecYear = Number(ecYearInput.trim()) || undefined;
      const batchYear = batchInput.trim() ? Number(batchInput.trim()) : undefined;
      const res = await getAttendanceOverview(token, { ec_year: ecYear, batch_year: batchYear });
      setOverview(res);
      setRunDetail(null);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load attendance analytics');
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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Attendance Analytics</Typography>

      <Card padded style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            placeholder="E.C. year"
            placeholderTextColor={colors.textMuted}
            value={ecYearInput}
            onChangeText={setEcYearInput}
            keyboardType="number-pad"
            style={inputStyle}
          />
          <TextInput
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

      {loading ? (
        <ActivityIndicator />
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
                onPress={() => void handleOpenRun(run.run_id)}
                style={{ paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}
              >
                <Typography variant="body">{run.course_title || run.course_id}</Typography>
                <Typography variant="bodySmMuted">
                  {run.batch_year != null ? `Batch ${run.batch_year}` : 'All batches'} · {run.registered_count} registered · {run.total_checkins} check-ins ({formatRate(run.average_attendance_rate_pct)})
                </Typography>
              </Pressable>
            ))}
          </Card>

          {detailLoading ? <ActivityIndicator /> : null}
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
  );
}
