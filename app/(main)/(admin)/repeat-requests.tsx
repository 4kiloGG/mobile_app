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
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { RepeatRequestItem, RepeatRequestStatus } from '@/schemas/repeat-requests';
import { decideRepeatRequest, listAdminRepeatRequests } from '@/services/repeat-requests';

const FILTERS: Array<{ label: string; value?: RepeatRequestStatus }> = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'All', value: undefined },
];

function statusTone(status: string): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  return 'neutral';
}

export default function AdminRepeatRequestsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [filter, setFilter] = useState<RepeatRequestStatus | undefined>('pending');
  const [items, setItems] = useState<RepeatRequestItem[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listAdminRepeatRequests(token, filter);
      setItems(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load repeat requests');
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Repeat Requests"
        subtitle="Review student batch repeat requests"
        icon="repeat-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && items.length > 0}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {FILTERS.map(f => {
            const active = filter === f.value;
            return (
              <Pressable
                key={f.label}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => setFilter(f.value)}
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
                  style={{ color: active ? colors.primaryContrast : colors.charcoal, fontWeight: '600' }}
                >
                  {f.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>

        {loading && items.length === 0 ? (
          <ListSkeleton count={3} />
        ) : error && items.length === 0 ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="repeat-outline"
            title="No repeat requests"
            description="No repeat requests found."
          />
        ) : (
          items.map(item => (
            <Card key={item.id} padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Typography variant="headingSm" style={{ flex: 1 }}>
                  {item.student_name || item.student_id}
                </Typography>
                <StatusBadge
                  label={item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  tone={statusTone(item.status)}
                />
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
                    accessibilityLabel="Optional decision note"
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
    </KeyboardAvoidingView>
  );
}
