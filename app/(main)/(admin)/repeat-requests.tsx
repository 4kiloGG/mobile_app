import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import { decideRepeatRequest, listAdminRepeatRequests } from '@/services/repeat-requests';
import type { RepeatRequestItem, RepeatRequestStatus } from '@/schemas/repeat-requests';

const FILTERS: Array<{ label: string; value?: RepeatRequestStatus }> = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'All', value: undefined },
];

export default function AdminRepeatRequestsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [filter, setFilter] = useState<RepeatRequestStatus | undefined>('pending');
  const [items, setItems] = useState<RepeatRequestItem[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await listAdminRepeatRequests(token, filter);
      setItems(list);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load repeat requests');
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecide = async (item: RepeatRequestItem, decision: 'approve' | 'reject') => {
    if (!token) return;
    setBusyId(item.id);
    try {
      await decideRepeatRequest(token, item.id, {
        decision,
        note: notes[item.id]?.trim() || undefined,
      });
      await load();
      Alert.alert('Done', decision === 'approve' ? 'Repeat request approved.' : 'Repeat request rejected.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to decide repeat request');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4] }}
    >
      <Typography variant="headingLg">Repeat Requests</Typography>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {FILTERS.map(f => {
          const active = filter === f.value;
          return (
            <Pressable
              key={f.label}
              onPress={() => setFilter(f.value)}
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
                {f.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <ActivityIndicator />
      ) : items.length === 0 ? (
        <Card padded>
          <Typography variant="bodySmMuted">No repeat requests found.</Typography>
        </Card>
      ) : (
        items.map(item => (
          <Card key={item.id} padded style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="headingSm">{item.student_name || item.student_id}</Typography>
              <Typography variant="bodySmMuted" style={{ textTransform: 'capitalize' }}>
                {item.status}
              </Typography>
            </View>
            <Typography variant="body">
              {item.member_id ? `${item.member_id} · ` : ''}Batch {item.from_batch_year} → Batch {item.to_batch_year}
            </Typography>
            {item.reason ? (
              <Typography variant="bodySmMuted">{item.reason}</Typography>
            ) : null}
            {item.decision_note ? (
              <Typography variant="bodySm">Note: {item.decision_note}</Typography>
            ) : null}
            {item.status === 'pending' ? (
              <View style={{ gap: 8, marginTop: 4 }}>
                <TextInput
                  placeholder="Optional decision note"
                  placeholderTextColor={colors.textMuted}
                  value={notes[item.id] || ''}
                  onChangeText={text => setNotes(prev => ({ ...prev, [item.id]: text }))}
                  style={{
                    borderColor: colors.borderSubtle,
                    borderWidth: 1,
                    borderRadius: 8,
                    padding: 10,
                    backgroundColor: colors.surfaceAlt,
                    color: colors.charcoal,
                  }}
                />
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <Button
                    title="Approve"
                    onPress={() => void handleDecide(item, 'approve')}
                    loading={busyId === item.id}
                    disabled={busyId !== null}
                  />
                  <Button
                    title="Reject"
                    variant="outline"
                    onPress={() => void handleDecide(item, 'reject')}
                    disabled={busyId !== null}
                  />
                </View>
              </View>
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}
