import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { YearlyWrapResponse } from '@/schemas/graduation';
import { getMyYearlyWrap } from '@/services/graduation';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export default function YearlyWrapScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [data, setData] = useState<YearlyWrapResponse | null>(null);
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await getMyYearlyWrap(token, selectedYear ?? undefined);
      setData(res);
    } catch (e: any) {
      setError(e?.message || 'Failed to load yearly wrap');
    } finally {
      setLoading(false);
    }
  }, [token, selectedYear]);

  useEffect(() => {
    void load();
  }, [load]);

  const header = (
    <ProfessionalHeader
      title="Yearly Wrap & History"
      subtitle="Your fellowship journey by Ethiopian calendar year"
      icon="ribbon-outline"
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
                Status: {data.account_status}
                {data.graduated_ec_year ? ` · Graduated ${data.graduated_ec_year} E.C.` : ''}
              </Typography>
              {data.member_id || data.batch_year != null ? (
                <Typography variant="bodySmMuted">
                  {formatMemberIdentity(data.member_id, data.batch_year, data.year_of_study)}
                </Typography>
              ) : null}
            </Card>

            <Card padded style={{ gap: 8 }}>
              <Typography variant="headingSm">Overall Figures</Typography>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
                <View style={{ flexBasis: '46%', flexGrow: 1 }}>
                  <Typography variant="bodySmMuted">Courses taken</Typography>
                  <Typography variant="headingSm">{data.totals.courses_taken}</Typography>
                </View>
                <View style={{ flexBasis: '46%', flexGrow: 1 }}>
                  <Typography variant="bodySmMuted">Courses completed</Typography>
                  <Typography variant="headingSm">{data.totals.courses_completed}</Typography>
                </View>
                <View style={{ flexBasis: '46%', flexGrow: 1 }}>
                  <Typography variant="bodySmMuted">Sessions attended</Typography>
                  <Typography variant="headingSm">{data.totals.course_sessions_present}</Typography>
                </View>
                <View style={{ flexBasis: '46%', flexGrow: 1 }}>
                  <Typography variant="bodySmMuted">Events attended</Typography>
                  <Typography variant="headingSm">{data.totals.events_attended}</Typography>
                </View>
              </View>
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

            {data.years.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No history yet"
                description="No course or event history recorded yet."
              />
            ) : (
              data.years.map(yr => (
                <Card key={yr.ec_year} padded style={{ gap: 8 }}>
                  <Typography variant="headingSm">{yr.ec_year} E.C.</Typography>
                  <Typography variant="bodySmMuted">
                    {yr.courses_taken} courses · {yr.courses_completed} completed · {yr.course_sessions_present}/{yr.course_sessions_held} sessions · {yr.events_attended} events
                  </Typography>
                  {yr.courses.map(c => (
                    <View key={c.run_id} style={{ paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                      <Typography variant="body">{c.title || c.course_id}</Typography>
                      <Typography variant="bodySmMuted">
                        {c.sessions_present}/{c.sessions_held} sessions{c.completed_at ? ' · Completed' : ''}
                      </Typography>
                    </View>
                  ))}
                  {yr.events.map(ev => (
                    <View key={`${ev.event_id}:${ev.timestamp}`} style={{ paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                      <Typography variant="body">{ev.title || ev.event_id}</Typography>
                      <Typography variant="bodySmMuted">Attended</Typography>
                    </View>
                  ))}
                </Card>
              ))
            )}

            {data.families.length > 0 ? (
              <Card padded style={{ gap: 6 }}>
                <Typography variant="headingSm">Family History</Typography>
                {data.families.map(f => (
                  <View key={`${f.family_id}:${f.joined_at || ''}`} style={{ paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                    <Typography variant="body">
                      {f.code || f.family_id}{f.name ? ` · ${f.name}` : ''} ({f.role})
                    </Typography>
                    <Typography variant="bodySmMuted">
                      {f.left_at ? 'Former membership' : 'Current family'}
                    </Typography>
                  </View>
                ))}
              </Card>
            ) : null}

            {data.batch_history.length > 0 ? (
              <Card padded style={{ gap: 6 }}>
                <Typography variant="headingSm">Batch History</Typography>
                {data.batch_history.map(bh => (
                  <View key={bh.id} style={{ paddingTop: 4, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}>
                    <Typography variant="body">
                      {bh.from_batch_year != null ? `Batch ${bh.from_batch_year} → ` : ''}Batch {bh.to_batch_year}
                    </Typography>
                    <Typography variant="bodySmMuted">
                      Reason: {bh.reason}{bh.note ? ` · ${bh.note}` : ''}
                    </Typography>
                  </View>
                ))}
              </Card>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}
