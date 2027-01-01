import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { StudentScorecard } from '@/schemas/attendance-analytics';
import { getMyScorecard } from '@/services/attendance-analytics';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

function formatRate(rate?: number | null): string {
  return typeof rate === 'number' ? `${rate}%` : '—';
}

function rateTone(rate?: number | null): 'success' | 'warning' | 'danger' | 'neutral' {
  if (typeof rate !== 'number') return 'neutral';
  if (rate >= 75) return 'success';
  if (rate >= 50) return 'warning';
  return 'danger';
}

export default function ScorecardScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [data, setData] = useState<StudentScorecard | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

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

  const header = (
    <ProfessionalHeader
      title="Attendance Scorecard"
      subtitle="Course and event attendance overview"
      icon="stats-chart-outline"
      onBack={() => router.back()}
    />
  );

  if (loading && !data) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && Boolean(data)}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {error ? (
          <LoadError message={error} onRetry={() => void load()} />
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
                  accessibilityRole="tab"
                  accessibilityState={{ selected: selectedYear === null }}
                  onPress={() => setSelectedYear(null)}
                  style={{
                    minHeight: 36,
                    justifyContent: 'center',
                    paddingVertical: 6,
                    paddingHorizontal: 14,
                    borderRadius: 18,
                    borderWidth: 1,
                    borderColor: selectedYear === null ? colors.primary : colors.borderSubtle,
                    backgroundColor: selectedYear === null ? colors.primary : colors.surface,
                  }}
                >
                  <Typography
                    variant="bodySm"
                    style={{
                      color: selectedYear === null ? colors.primaryContrast : colors.charcoal,
                      fontWeight: '600',
                    }}
                  >
                    All Years
                  </Typography>
                </Pressable>
                {data.available_ec_years.map(yr => {
                  const active = selectedYear === yr;
                  return (
                    <Pressable
                      key={yr}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => setSelectedYear(yr)}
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
                          fontWeight: '600',
                        }}
                      >
                        {yr} E.C.
                      </Typography>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <Card padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Typography variant="headingSm">Course Attendance</Typography>
                <StatusBadge
                  label={formatRate(data.course_attendance.attendance_rate_pct)}
                  tone={rateTone(data.course_attendance.attendance_rate_pct)}
                />
              </View>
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

            <Card padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Typography variant="headingSm">Event Attendance</Typography>
                <StatusBadge
                  label={formatRate(data.event_attendance.attendance_rate_pct)}
                  tone={rateTone(data.event_attendance.attendance_rate_pct)}
                />
              </View>
              <Typography variant="bodySmMuted">
                {data.event_attendance.events_attended}/{data.event_attendance.events_held} events attended · {formatRate(data.event_attendance.attendance_rate_pct)}
              </Typography>
              {data.event_attendance.events.length === 0 ? (
                <Typography variant="bodySmMuted">No events attended for this period.</Typography>
              ) : (
                data.event_attendance.events.map(ev => (
                  <View key={`${ev.event_id}:${ev.timestamp}`} style={{ paddingTop: 6, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                    <Typography variant="body">{ev.title || ev.event_id}</Typography>
                    <Typography variant="bodySmMuted">Attended ({ev.method === 'qr' ? 'QR scan' : 'marked by staff'})</Typography>
                  </View>
                ))
              )}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
