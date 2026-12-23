import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import { getMyProfile } from '@/services/profile';
import {
  cancelRepeatRequest,
  createRepeatRequest,
  listMyRepeatRequests,
} from '@/services/repeat-requests';
import { formatBatchAndYear } from '@/utils/ethiopian-calendar';
import type { Profile } from '@/schemas/profile';
import type { RepeatRequestItem } from '@/schemas/repeat-requests';

const STATUS_LABEL: Record<RepeatRequestItem['status'], string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

export default function RepeatRequestScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [items, setItems] = useState<RepeatRequestItem[]>([]);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [me, list] = await Promise.all([
        getMyProfile(token),
        listMyRepeatRequests(token),
      ]);
      setProfile(me.profile);
      setItems(list);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load repeat requests');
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

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4] }}
    >
      <Typography variant="headingLg">Repeat-Year Requests</Typography>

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
          <Card padded>
            <Typography variant="bodySmMuted">No repeat requests yet.</Typography>
          </Card>
        ) : (
          items.map(item => (
            <Card key={item.id} padded>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body" style={{ fontWeight: '600' }}>
                  Batch {item.from_batch_year} → Batch {item.to_batch_year}
                </Typography>
                <Typography variant="bodySm" style={{ color: item.status === 'approved' ? colors.primary : colors.textMuted }}>
                  {STATUS_LABEL[item.status]}
                </Typography>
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
    </ScrollView>
  );
}
