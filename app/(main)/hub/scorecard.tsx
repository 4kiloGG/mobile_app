import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import { Typography } from '@/components/primitives/Typography';
import { getMyScorecard } from '@/services/attendance-analytics';
import type { StudentScorecard } from '@/schemas/attendance-analytics';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

function formatRate(rate?: number | null): string {
  return typeof rate === 'number' ? `${rate}%` : '—';
}

export default function ScorecardScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [data, setData] = useState<StudentScorecard | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMyScorecard(token, selectedYear ?? undefined);
      setData(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to load scorecard');
    } finally {
      setLoading(false);
    }
  }, [token, selectedYear]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Attendance Scorecard</Typography>

      {error ? (
        <Card padded>
          <Typography variant="bodySmMuted">{error}</Typography>
        </Card>
      ) : null}

      {data ? (
        <>
          <Card padded style={{ gap: 4 }}>
            <Typography variant="headingSm">{data.full_name || 'Student'}</Typography>
            <Typography variant="bodySmMuted">
              {formatMemberIdentity(data.member_id, data.batch_year, data.year_of_study) || data.account_status}
            </Typography>
          </Card>

          {data.available_ec_years.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Pressable
                onPress={() => setSelectedYear(null)}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 14,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: selectedYear === null ? colors.primary : colors.borderSubtle,
                  backgroundColor: selectedYear === null ? colors.primary : colors.surface,
                }}
              >
                <Typography
                  variant="bodySm"
                  style={{ color: selectedYear === null ? colors.primaryContrast : colors.charcoal, fontWeight: '600' }}
                >
                  All Years
                </Typography>
              </Pressable>
              {data.available_ec_years.map(yr => {
                const active = selectedYear === yr;
                return (
                  <Pressable
                    key={yr}
                    onPress={() => setSelectedYear(yr)}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 14,
                      borderRadius: 16,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.primary : colors.surface,
                    }}
                  >
                    <Typography
                      variant="bodySm"
                      style={{ color: active ? colors.primaryContrast : colors.charcoal, fontWeight: '600' }}
                    >
                      {yr} E.C.
                    </Typography>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Separate Course Attendance Card */}
          <Card padded style={{ gap: 8 }}>
            <Typography variant="headingSm">Course Attendance</Typography>
            <Typography variant="bodySmMuted">
              {data.course_attendance.courses_registered} registered · {data.course_attendance.courses_completed} completed · {data.course_attendance.sessions_present}/{data.course_attendance.sessions_held} sessions · {formatRate(data.course_attendance.attendance_rate_pct)}
            </Typography>
            {data.course_attendance.runs.length === 0 ? (
              <Typography variant="bodySmMuted">No course runs recorded for this period.</Typography>
            ) : (
              data.course_attendance.runs.map(run => (
                <View key={run.run_id} style={{ paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                  <Typography variant="body">{run.course_title || run.course_id}</Typography>
                  <Typography variant="bodySmMuted">
                    {run.ec_year} E.C. · {run.present_count}/{run.week_count} sessions ({formatRate(run.attendance_rate_pct)}){run.completed_at ? ' · Completed' : ''}
                  </Typography>
                </View>
              ))
            )}
          </Card>

          {/* Separate Event Attendance Card */}
          <Card padded style={{ gap: 8 }}>
            <Typography variant="headingSm">Event Attendance</Typography>
            <Typography variant="bodySmMuted">
              {data.event_attendance.events_attended}/{data.event_attendance.events_held} events attended · {formatRate(data.event_attendance.attendance_rate_pct)}
            </Typography>
            {data.event_attendance.events.length === 0 ? (
              <Typography variant="bodySmMuted">No events attended for this period.</Typography>
            ) : (
              data.event_attendance.events.map(ev => (
                <View key={`${ev.event_id}:${ev.timestamp}`} style={{ paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                  <Typography variant="body">{ev.title || ev.event_id}</Typography>
                  <Typography variant="bodySmMuted">Attended ({ev.method})</Typography>
                </View>
              ))
            )}
          </Card>
        </>
      ) : null}
    </ScrollView>
  );
}
