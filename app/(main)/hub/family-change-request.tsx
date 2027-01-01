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
import type { FamilyChangeRequestItem } from '@/schemas/family-change-requests';
import {
  cancelFamilyChangeRequest,
  createFamilyChangeRequest,
  listMyFamilyChangeRequests,
} from '@/services/family-change-requests';

function requestTone(status: string): 'success' | 'danger' | 'warning' | 'neutral' {
  if (status === 'approved') return 'success';
  if (status === 'rejected') return 'danger';
  if (status === 'pending') return 'warning';
  return 'neutral';
}

export default function FamilyChangeRequestScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [items, setItems] = useState<FamilyChangeRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const list = await listMyFamilyChangeRequests(token);
      setItems(list);
    } catch (e: any) {
      setError(e?.message || 'Failed to load family change requests');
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Family Change Request"
        subtitle="Request a family assignment or transfer"
        icon="swap-horizontal-outline"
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
        {!hasPending ? (
          <Card padded style={{ gap: 10 }}>
            <Typography variant="headingSm">Request a Change or Family</Typography>
            <TextInput
              accessibilityLabel="Reason for family change request"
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

        {loading && items.length === 0 ? (
          <ListSkeleton count={2} />
        ) : error && items.length === 0 ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : items.length === 0 ? (
          <EmptyState
            icon="swap-horizontal-outline"
            title="No requests yet"
            description="No family change requests yet."
          />
        ) : (
          items.map(item => (
            <Card key={item.id} padded style={{ gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <Typography variant="headingSm" style={{ flex: 1 }}>
                  {item.current_family_code || 'Unassigned'}
                  {item.assigned_family_code ? ` → ${item.assigned_family_code}` : ''}
                </Typography>
                <StatusBadge
                  label={item.status.charAt(0).toUpperCase() + item.status.slice(1)}
                  tone={requestTone(item.status)}
                />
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
    </KeyboardAvoidingView>
  );
}
