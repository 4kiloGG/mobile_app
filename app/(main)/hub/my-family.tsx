import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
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
import TextField from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import {
  cancelLeaveRequest,
  createLeaveRequest,
  getMyFamily,
  leaderDecideLeaveRequest,
  listLeaveRequests,
} from '@/services/families';
import type { LeaveRequest } from '@/schemas/leave';
import { answerTone, leaderAnswer } from '@/utils/family-requests';

export default function MyFamilyScreen() {
  const { token, user, isGraduated } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [leaveReqs, setLeaveReqs] = useState<any[] | null>(null);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [canceling, setCanceling] = useState<string | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async (isRefresh = false) => {
    if (!token) return;
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    setLeaveLoading(true);

    try {
      const [familyRes, leaveRes] = await Promise.all([
        getMyFamily(token),
        listLeaveRequests(token).catch(() => ({ items: [] })),
      ]);
      setData(familyRes);
      setLeaveReqs((leaveRes as any)?.items || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load my family');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLeaveLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const family = data?.family;
  const members = data?.members || [];
  const headerSubtitle = family
    ? `${family.code}${family.name ? ` – ${family.name}` : ''}`
    : 'Spiritual family group';

  const header = (
    <ProfessionalHeader
      title="My Family"
      subtitle={headerSubtitle}
      icon="people-outline"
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

  if (error && !data) {
    const msg = /401|403|invalid_token/i.test(error)
      ? 'You are not signed in or your session expired.'
      : error;
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={msg} onRetry={() => void load()} />
        </View>
      </View>
    );
  }

  if (!family) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad }}>
          <EmptyState
            icon="people-outline"
            title="No family yet"
            description="You are not assigned to a family yet."
            action={
              !isGraduated ? (
                <Button
                  title="Request a Family"
                  onPress={() => router.push('/(main)/hub/family-change-request' as any)}
                />
              ) : undefined
            }
          />
        </View>
      </View>
    );
  }

  // Leaders and admins also get other people's requests in this list.
  const openReq = (leaveReqs || []).find((r) => r.requested_by === user?.id && !r.resolved_at && !r.cancelled_at);

  const myRole: 'father' | 'mother' | null =
    data?.my_role === 'father' || data?.my_role === 'mother' ? data.my_role : null;
  const toAnswer: LeaveRequest[] = myRole && !isGraduated
    ? (leaveReqs || []).filter(
        (r) => r.family_id === family.id && r.requested_by !== user?.id && !r.resolved_at && !r.cancelled_at,
      )
    : [];

  async function handleAnswer(id: string, approve: boolean) {
    if (!token) return;
    try {
      setAnswering(id);
      await leaderDecideLeaveRequest(token, id, { approve });
    } catch (e: any) {
      Alert.alert('Answer not saved', e?.message || 'Please try again.');
    }
    try {
      const res: any = await listLeaveRequests(token);
      setLeaveReqs(res?.items || []);
    } catch {
      // The list on screen stays; pulling down loads it again.
    } finally {
      setAnswering(null);
    }
  }

  async function handleCreate() {
    if (!token) return;
    try {
      setSubmitting(true);
      await createLeaveRequest(token, desc ? { description: desc } : {});
      setModalOpen(false);
      setDesc('');
      const res: any = await listLeaveRequests(token);
      setLeaveReqs(res?.items || []);
    } catch (e: any) {
      Alert.alert('Leave request', e?.message || 'Failed to create leave request');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    if (!token) return;
    try {
      setCanceling(id);
      await cancelLeaveRequest(token, id);
      const res: any = await listLeaveRequests(token);
      setLeaveReqs(res?.items || []);
    } catch (e: any) {
      Alert.alert('Cancel failed', e?.message || 'Failed to cancel request');
    } finally {
      setCanceling(null);
    }
  }

  const memberRoleLabel = (role: string) =>
    role === 'father' ? 'Father' : role === 'mother' ? 'Mother' : 'Member';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <FlatList
        keyboardShouldPersistTaps="handled"
        data={members}
        keyExtractor={(item) => `${item.student_id}:${item.role}`}
        contentContainerStyle={{ padding: horizontalPad, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 12 }}>
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              {family.code}{family.name ? ` – ${family.name}` : ''}
            </Typography>

            {isGraduated || leaveLoading ? null : openReq ? (
              <Card padded style={{ gap: 10, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                  Leave request pending
                </Typography>
                <Typography variant="bodySmMuted">
                  Waiting for approval. You can cancel while it is pending.
                </Typography>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {(['father', 'mother'] as const).map(leader => {
                    const answer = leaderAnswer(openReq, leader);
                    return (
                      <StatusBadge
                        key={leader}
                        label={`${leader === 'father' ? 'Father' : 'Mother'} ${answer}`}
                        tone={answerTone(answer)}
                      />
                    );
                  })}
                  <StatusBadge
                    label={`Admin ${openReq.admin_approved ? 'approved' : 'pending'}`}
                    tone={openReq.admin_approved ? 'success' : 'neutral'}
                  />
                </View>
                <Button
                  title={canceling === openReq.id ? 'Cancelling…' : 'Cancel request'}
                  onPress={() => handleCancel(openReq.id)}
                  loading={canceling === openReq.id}
                  variant="outline"
                />
              </Card>
            ) : (
              <Card padded style={{ gap: 10, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Typography variant="bodySmMuted">
                  Need to change or leave your family? Submit a request for approval.
                </Typography>
                <Button
                  title="Request Family Change"
                  onPress={() => router.push('/(main)/hub/family-change-request' as any)}
                />
                <Button
                  title="Request to leave"
                  variant="outline"
                  onPress={() => setModalOpen(true)}
                />
              </Card>
            )}

            {myRole && toAnswer.length ? (
              <>
                <Typography variant="bodySm" style={{ fontWeight: '600', color: colors.textMuted, marginTop: 4 }}>
                  Waiting for your answer or the admin
                </Typography>
                {toAnswer.map((request) => {
                  const answer = leaderAnswer(request, myRole);
                  const name = request.student_name || 'This member';
                  return (
                    <Card key={request.id} padded style={{ gap: 10, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                      <Typography variant="headingSm" style={{ color: colors.charcoal }}>
                        {name} asks to leave
                      </Typography>
                      <Typography variant="bodySmMuted">{request.description || 'No reason given'}</Typography>
                      <View style={{ flexDirection: 'row' }}>
                        <StatusBadge
                          label={answer === 'pending' ? 'You have not answered' : `You ${answer}`}
                          tone={answerTone(answer)}
                        />
                      </View>
                      <Typography variant="bodySmMuted">
                        An admin makes the final decision. You can change your answer until then.
                      </Typography>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                        {answer !== 'approved' ? (
                          <Button
                            title="Approve"
                            accessibilityLabel={`Approve ${name} leaving`}
                            disabled={answering !== null}
                            loading={answering === request.id}
                            onPress={() => void handleAnswer(request.id, true)}
                          />
                        ) : null}
                        {answer !== 'declined' ? (
                          <Button
                            title="Decline"
                            accessibilityLabel={`Decline ${name} leaving`}
                            variant="outline"
                            disabled={answering !== null}
                            onPress={() => void handleAnswer(request.id, false)}
                          />
                        ) : null}
                      </View>
                    </Card>
                  );
                })}
              </>
            ) : null}

            <Typography variant="bodySm" style={{ fontWeight: '600', color: colors.textMuted, marginTop: 4 }}>
              Members
            </Typography>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No members listed"
            description="Members will appear here once assigned."
          />
        }
        renderItem={({ item }) => {
          const isLeader = item.role === 'father' || item.role === 'mother';
          return (
            <View
              style={{
                paddingVertical: 12,
                borderBottomColor: colors.borderSubtle,
                borderBottomWidth: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <Typography variant="body" style={{ color: colors.charcoal, flex: 1 }}>
                {item.student_full_name || item.student_id}
              </Typography>
              <StatusBadge
                label={memberRoleLabel(item.role)}
                tone={isLeader ? 'info' : 'neutral'}
              />
            </View>
          );
        }}
      />

      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, backgroundColor: '#0009', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 520,
              backgroundColor: colors.surface,
              borderRadius: 16,
              padding: 20,
              borderColor: colors.borderSubtle,
              borderWidth: 1,
              gap: 12,
            }}
          >
            <Typography variant="headingSm" style={{ color: colors.charcoal }}>
              Request to leave
            </Typography>
            <Typography variant="bodySmMuted">
              Optionally share a note for leaders/admins.
            </Typography>
            <TextField
              placeholder="Add a note (optional)"
              value={desc}
              onChangeText={setDesc}
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
            />
            <View style={{ flexDirection: 'row', gap: 10, justifyContent: 'flex-end' }}>
              <Button
                title="Cancel"
                variant="ghost"
                onPress={() => setModalOpen(false)}
              />
              <Button
                title={submitting ? 'Submitting…' : 'Submit request'}
                onPress={handleCreate}
                loading={submitting}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
