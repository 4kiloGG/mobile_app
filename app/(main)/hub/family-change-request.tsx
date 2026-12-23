import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import {
  cancelFamilyChangeRequest,
  createFamilyChangeRequest,
  listMyFamilyChangeRequests,
} from '@/services/family-change-requests';
import type { FamilyChangeRequestItem } from '@/schemas/family-change-requests';

export default function FamilyChangeRequestScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [reason, setReason] = useState('');
  const [items, setItems] = useState<FamilyChangeRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const list = await listMyFamilyChangeRequests(token);
      setItems(list);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load family change requests');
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
    if (!reason.trim()) {
      Alert.alert('Reason required', 'Please tell the admin why you need a family change.');
      return;
    }
    setSubmitting(true);
    try {
      await createFamilyChangeRequest(token, reason);
      setReason('');
      await load();
      Alert.alert('Submitted', 'Your family change request has been sent.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id: string) => {
    if (!token) return;
    setSubmitting(true);
    try {
      await cancelFamilyChangeRequest(token, id);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to cancel request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Family Change Request</Typography>

      {!hasPending ? (
        <Card padded style={{ gap: 10 }}>
          <Typography variant="headingSm">Request a Change or Family</Typography>
          <TextInput
            placeholder="Share your reason"
            placeholderTextColor={colors.textMuted}
            value={reason}
            onChangeText={setReason}
            multiline
            style={{
              borderColor: colors.borderSubtle,
              borderWidth: 1,
              borderRadius: 8,
              padding: 10,
              minHeight: 88,
              textAlignVertical: 'top',
              backgroundColor: colors.surfaceAlt,
              color: colors.charcoal,
            }}
          />
          <Button
            title={submitting ? 'Submitting…' : 'Submit Request'}
            disabled={submitting}
            onPress={() => void handleSubmit()}
          />
        </Card>
      ) : null}

      {loading ? (
        <ActivityIndicator />
      ) : items.length === 0 ? (
        <Card padded>
          <Typography variant="bodySmMuted">No family change requests yet.</Typography>
        </Card>
      ) : (
        items.map(item => (
          <Card key={item.id} padded style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Typography variant="headingSm">
                {item.current_family_code || 'Unassigned'}
                {item.assigned_family_code ? ` → ${item.assigned_family_code}` : ''}
              </Typography>
              <Typography variant="bodySmMuted" style={{ textTransform: 'capitalize' }}>
                {item.status}
              </Typography>
            </View>
            <Typography variant="bodySm">{item.reason}</Typography>
            {item.decision_note ? (
              <Typography variant="bodySmMuted">Note: {item.decision_note}</Typography>
            ) : null}
            {item.status === 'pending' ? (
              <Button
                title="Cancel Request"
                variant="outline"
                disabled={submitting}
                onPress={() => void handleCancel(item.id)}
              />
            ) : null}
          </Card>
        ))
      )}
    </ScrollView>
  );
}
