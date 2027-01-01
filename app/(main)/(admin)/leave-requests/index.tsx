import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, FlatList, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import Select from '@/components/primitives/Select';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { LeaveRequest } from '@/schemas/leave';
import { adminKeys } from '@/services/cache/keys-admin';
import { adminDecideLeaveRequest, listLeaveRequests } from '@/services/families';
import { answerTone, familyWarning, leaderAnswer } from '@/utils/family-requests';

export default function AdminLeaveRequests() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [items, setItems] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'pending' | 'closed'>('pending');
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listLeaveRequests(token);
      setItems(res?.items || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      const isClosed = !!(r.resolved_at || r.cancelled_at);
      return filter === 'pending' ? !isClosed : isClosed;
    });
  }, [items, filter]);

  async function decide(
    id: string,
    decision: { admin_approved: boolean },
  ) {
    if (!token) return;
    try {
      setDecidingId(id);
      const result = await adminDecideLeaveRequest(token, id, decision);
      await load();
      await queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      const replyWarnings = Array.isArray(result?.request?.warnings) ? result.request.warnings : [];
      if (replyWarnings.length) {
        Alert.alert('Decision saved with warnings', replyWarnings.map((w: string) => `• ${familyWarning(w)}`).join('\n'));
      }
    } catch (e: any) {
      Alert.alert('Action failed', e?.message || 'Failed to apply decision');
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Leave Requests"
        subtitle="Review family leave approvals"
        icon="exit-outline"
        onBack={() => router.back()}
      />

      <View style={{ paddingHorizontal: horizontalPad, paddingTop: 12, paddingBottom: 8 }}>
        <Select
          value={filter}
          onChange={(v) => setFilter(v as 'pending' | 'closed')}
          options={[
            { label: 'Pending', value: 'pending' },
            { label: 'Closed', value: 'closed' },
          ]}
        />
      </View>

      {loading && items.length === 0 ? (
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      ) : error && items.length === 0 ? (
        <View style={{ padding: horizontalPad }}>
          <LoadError message={error} onRetry={() => void load()} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ padding: horizontalPad, paddingBottom: 32, gap: 12 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={loading && items.length > 0}
              onRefresh={() => void load()}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="exit-outline"
              title="No leave requests"
              description="No leave requests in this view."
            />
          }
          renderItem={({ item }) => {
            const isClosed = !!(item.resolved_at || item.cancelled_at);
            const pending = !isClosed;
            return (
              <Card padded style={{ gap: 8, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                  {item.student_name || `Request ${item.id.slice(0, 8)}…`}
                </Typography>
                <Typography variant="bodySmMuted">
                  {[item.student_member_id, item.family_name && `Leaving ${item.family_name}`, new Date(item.requested_at).toLocaleDateString()]
                    .filter(Boolean)
                    .join(' · ')}
                </Typography>
                <Typography variant="bodySmMuted">
                  {item.description || 'No reason given'}
                </Typography>
                {(item.warnings ?? []).length ? (
                  <View accessibilityRole="alert" style={{ borderRadius: 8, padding: 10, backgroundColor: colors.surfaceAlt, gap: 2 }}>
                    <Typography variant="bodySm" style={{ color: colors.statusError, fontWeight: '600' }}>
                      Approval warnings
                    </Typography>
                    {(item.warnings ?? []).map((warning, index) => (
                      <Typography key={`${item.id}-warning-${index}`} variant="bodySmMuted">
                        • {familyWarning(warning)}
                      </Typography>
                    ))}
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {(['father', 'mother'] as const).map(leader => {
                    const answer = leaderAnswer(item, leader);
                    return (
                      <StatusBadge
                        key={leader}
                        label={`${leader === 'father' ? 'Father' : 'Mother'} ${answer}`}
                        tone={answerTone(answer)}
                      />
                    );
                  })}
                  {isClosed ? (
                    <StatusBadge
                      label={item.cancelled_at ? 'Cancelled by the student' : item.admin_approved ? 'Approved' : 'Rejected'}
                      tone={item.admin_approved ? 'success' : 'neutral'}
                    />
                  ) : null}
                </View>
                {pending ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    <Button
                      title={decidingId === item.id ? 'Approving…' : 'Approve'}
                      onPress={() => {
                        const needsCosign = !(item.father_approved && item.mother_approved);
                        const notes = (item.warnings ?? []).map(familyWarning);
                        if (needsCosign) notes.push('The family leaders have not both approved.');
                        Alert.alert(
                          'Confirm leave approval',
                          [`Remove ${item.student_name || 'the student'} from ${item.family_name || 'the family'}?`, ...notes].join('\n\n'),
                          [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Approve', style: 'destructive', onPress: () => decide(item.id, { admin_approved: true }) },
                          ],
                        );
                      }}
                      loading={decidingId === item.id}
                    />
                    <Button
                      title="Reject"
                      variant="outline"
                      disabled={decidingId === item.id}
                      onPress={() =>
                        Alert.alert(
                          'Reject leave request',
                          `${item.student_name || 'The student'} stays in ${item.family_name || 'the family'}.`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            { text: 'Reject', style: 'destructive', onPress: () => decide(item.id, { admin_approved: false }) },
                          ],
                        )
                      }
                    />
                  </View>
                ) : null}
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}
