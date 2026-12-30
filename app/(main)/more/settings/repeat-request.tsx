import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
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
import type { Profile } from '@/schemas/profile';
import type { RepeatRequestItem } from '@/schemas/repeat-requests';
import { getMyProfile } from '@/services/profile';
import {
  cancelRepeatRequest,
  createRepeatRequest,
  listMyRepeatRequests,
} from '@/services/repeat-requests';
import { formatBatchAndYear } from '@/utils/ethiopian-calendar';

const STATUS_LABEL: Record<RepeatRequestItem['status'], string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

function statusTone(status: RepeatRequestItem['status']): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  return 'neutral';
}

export default function RepeatRequestScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<RepeatRequestItem[]>([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [me, list] = await Promise.all([
        getMyProfile(token),
        listMyRepeatRequests(token),
      ]);
      setProfile(me.profile);
      setItems(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load repeat requests');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasPending = items.some(i => i.status === 'pending');

  const handleSubmit = async () => {
    if (!token) return;
    setSubmitting(true);
    try {
      await createRepeatRequest(token, reason);
      setReason('');
      await load();
      Alert.alert('Submitted', 'Your repeat-year request has been sent to admins.');
    } catch (e: any) {
      Alert.alert('Could Not Submit', e?.message || 'Failed to submit repeat request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = (requestId: string) => {
    if (!token) return;
    Alert.alert('Cancel Request', 'Are you sure you want to cancel this repeat request?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelRepeatRequest(token, requestId);
            await load();
          } catch (e: any) {
            Alert.alert('Error', e?.message || 'Failed to cancel request');
          }
        },
      },
    ]);
  };

  const header = (
    <ProfessionalHeader
      title="Repeat-Year Requests"
      subtitle="Move to the next batch while keeping your family"
      icon="repeat-outline"
      onBack={() => router.back()}
    />
  );

  if (loading && !profile) {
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && Boolean(profile)}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {error && !profile ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : (
          <>
            <Card padded>
              <Typography variant="bodySmMuted">Current Batch & Year</Typography>
              <Typography variant="headingSm" style={{ marginTop: 4 }}>
                {formatBatchAndYear(profile?.batch_year, profile?.year_of_study, profile?.academic_year) || 'Not set'}
              </Typography>
              <Typography variant="bodySmMuted" style={{ marginTop: 8 }}>
                When approved, you move to the next batch immediately while keeping your current family.
              </Typography>
            </Card>

            {!hasPending && profile?.batch_year != null ? (
              <Card padded>
                <Typography variant="headingSm" style={{ marginBottom: 8 }}>
                  Request to Repeat a Year
                </Typography>
                <TextInput
                  accessibilityLabel="Reason for repeat request"
                  value={reason}
                  onChangeText={setReason}
                  placeholder="Reason (optional)"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  style={{
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.borderSubtle,
                    borderWidth: 1,
                    borderRadius: 10,
                    padding: 12,
                    minHeight: 80,
                    textAlignVertical: 'top',
                    color: colors.charcoal,
                    marginBottom: 12,
                  }}
                />
                <Button
                  title={submitting ? 'Submitting…' : 'Submit Repeat Request'}
                  onPress={() => void handleSubmit()}
                  loading={submitting}
                  disabled={submitting}
                />
              </Card>
            ) : null}

            <View style={{ gap: 12 }}>
              <Typography variant="headingSm">History</Typography>
              {items.length === 0 ? (
                <EmptyState
                  icon="repeat-outline"
                  title="No repeat requests"
                  description="No repeat requests yet."
                />
              ) : (
                items.map(item => (
                  <Card key={item.id} padded>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <Typography variant="body" style={{ fontWeight: '600', flex: 1 }}>
                        Batch {item.from_batch_year} → Batch {item.to_batch_year}
                      </Typography>
                      <StatusBadge
                        label={STATUS_LABEL[item.status]}
                        tone={statusTone(item.status)}
                      />
                    </View>
                    {item.reason ? (
                      <Typography variant="bodySmMuted" style={{ marginTop: 6 }}>
                        {item.reason}
                      </Typography>
                    ) : null}
                    {item.decision_note ? (
                      <Typography variant="bodySm" style={{ marginTop: 6 }}>
                        Admin note: {item.decision_note}
                      </Typography>
                    ) : null}
                    {item.status === 'pending' ? (
                      <View style={{ marginTop: 10 }}>
                        <Button
                          title="Cancel Request"
                          variant="outline"
                          onPress={() => handleCancel(item.id)}
                        />
                      </View>
                    ) : null}
                  </Card>
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
