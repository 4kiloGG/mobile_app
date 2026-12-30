import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import { listFamilies } from '@/services/families';
import {
  decideFamilyChangeRequest,
  listAdminFamilyChangeRequests,
} from '@/services/family-change-requests';
import type {
  FamilyChangeRequestItem,
  FamilyChangeRequestStatus,
} from '@/schemas/family-change-requests';
import { adminKeys } from '@/services/cache/keys-admin';

const FILTERS: Array<{ label: string; value?: FamilyChangeRequestStatus }> = [
  { label: 'Pending', value: 'pending' },
  { label: 'Approved', value: 'approved' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'All', value: undefined },
];

export default function AdminFamilyChangeRequestsScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FamilyChangeRequestStatus | undefined>('pending');
  const [items, setItems] = useState<FamilyChangeRequestItem[]>([]);
  const [families, setFamilies] = useState<Array<{ id: string; code: string; name?: string | null; active?: boolean }>>([]);
  const [selectedFamily, setSelectedFamily] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [reqs, famRes] = await Promise.all([
        listAdminFamilyChangeRequests(token, filter),
        listFamilies(token),
      ]);
      setItems(reqs);
      const activeFams = (famRes?.items || []).filter((f: any) => f.active !== false);
      setFamilies(activeFams);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load family change requests');
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecide = async (item: FamilyChangeRequestItem, decision: 'approve' | 'reject', confirmed = false) => {
    if (!token) return;
    const assigned_family_id = selectedFamily[item.id];
    if (decision === 'approve' && !assigned_family_id) {
      Alert.alert('Select a family', 'Choose the new family to assign before approving.');
      return;
    }
    if (decision === 'approve' && !confirmed) {
      const target = families.find(f => f.id === assigned_family_id);
      const warningText = item.warnings.length
        ? `Warnings:\n${item.warnings.map(w => `• ${w}`).join('\n')}`
        : 'No family leadership warnings were returned.';
      Alert.alert(
        'Confirm family change',
        `This moves ${item.student_name || 'the student'} from ${item.current_family_code || 'their current family'} to ${target?.code || 'the selected family'}.\n\n${warningText}\n\nContinue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Approve & Assign', onPress: () => void handleDecide(item, decision, true) },
        ]
      );
      return;
    }
    setBusyId(item.id);
    try {
      const result = await decideFamilyChangeRequest(token, item.id, {
        decision,
        assigned_family_id: decision === 'approve' ? assigned_family_id : undefined,
        note: notes[item.id]?.trim() || undefined,
      });
      await load();
      await queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
      const replyWarnings = Array.isArray(result?.warnings) ? result.warnings : [];
      const baseMsg = decision === 'approve' ? 'Family change approved.' : 'Request rejected.';
      const warningSuffix = replyWarnings.length
        ? `\n\nWarnings:\n${replyWarnings.map(w => `• ${w}`).join('\n')}`
        : '';
      Alert.alert('Done', `${baseMsg}${warningSuffix}`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to decide request');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Family Change Requests</Typography>
      <Button title="View Family Leave Requests" variant="outline" onPress={() => router.push('/(main)/(admin)/leave-requests' as any)} />
      <Button title="Allocate Unassigned Students" variant="outline" onPress={() => router.push('/(main)/(admin)/allocation-preview' as any)} />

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
          <Typography variant="bodySmMuted">No family change requests found.</Typography>
        </Card>
      ) : (
        items.map(item => {
          const candidates = families.filter(f => f.id !== item.current_family_id);
          return (
            <Card key={item.id} padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="headingSm">{item.student_name || item.student_id}</Typography>
                <Typography variant="bodySmMuted" style={{ textTransform: 'capitalize' }}>
                  {item.status}
                </Typography>
              </View>
              <Typography variant="bodySmMuted">
                {[item.member_id, `Current: ${item.current_family_code || 'Unassigned'}`].filter(Boolean).join(' · ')}
              </Typography>
              <Typography variant="bodySm">{item.reason}</Typography>
              {item.warnings.length ? (
                <View accessibilityRole="alert" style={{ borderRadius: 8, padding: 10, backgroundColor: colors.surfaceAlt }}>
                  <Typography variant="bodySm" style={{ color: colors.statusError, fontWeight: '600' }}>Approval warnings</Typography>
                  {item.warnings.map((warning, index) => <Typography key={`${item.id}-warning-${index}`} variant="bodySmMuted">• {warning}</Typography>)}
                </View>
              ) : null}
              {item.assigned_family_code ? (
                <Typography variant="bodySmMuted">Assigned: {item.assigned_family_code}</Typography>
              ) : null}
              {item.decision_note ? (
                <Typography variant="bodySm">Note: {item.decision_note}</Typography>
              ) : null}
              {item.status === 'pending' ? (
                <View style={{ gap: 8, marginTop: 4 }}>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {candidates.map(f => {
                      const picked = selectedFamily[item.id] === f.id;
                      return (
                        <Pressable
                          key={f.id}
                          onPress={() => setSelectedFamily(prev => ({ ...prev, [item.id]: f.id }))}
                          style={{
                            paddingVertical: 5,
                            paddingHorizontal: 10,
                            borderRadius: 14,
                            borderWidth: 1,
                            borderColor: picked ? colors.primary : colors.borderSubtle,
                            backgroundColor: picked ? colors.primary : colors.surfaceAlt,
                          }}
                        >
                          <Typography
                            variant="bodySm"
                            style={{ color: picked ? colors.primaryContrast : colors.charcoal }}
                          >
                            {f.code}{f.name ? ` · ${f.name}` : ''}
                          </Typography>
                        </Pressable>
                      );
                    })}
                  </View>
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
                      title="Approve & Assign"
                      loading={busyId === item.id}
                      disabled={busyId !== null}
                      onPress={() => void handleDecide(item, 'approve')}
                    />
                    <Button
                      title="Reject"
                      variant="outline"
                      disabled={busyId !== null}
                      onPress={() => void handleDecide(item, 'reject')}
                    />
                  </View>
                </View>
              ) : null}
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}
