import { useCallback, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, Modal, Pressable, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import TagChip from '@/components/primitives/TagChip';
import { useAuth } from '@/contexts/AuthContext';
import { getMyFamily, listLeaveRequests, createLeaveRequest, cancelLeaveRequest } from '@/services/families';
import { cancelFamilyChangeRequest, listMyFamilyChangeRequests } from '@/services/family-change-requests';
import type { LeaveRequest } from '@/schemas/leave';
import type { FamilyChangeRequestItem } from '@/schemas/family-change-requests';
import Button from '@/components/primitives/Button';
import TextField from '@/components/primitives/TextField';

export default function MyFamilyScreen() {
  const { token, user, isGraduated } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leaveReqs, setLeaveReqs] = useState<LeaveRequest[]>([]);
  const [changeReqs, setChangeReqs] = useState<FamilyChangeRequestItem[]>([]);
  const [requestLoading, setRequestLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [canceling, setCanceling] = useState<string | null>(null);
  const [cancelingChange, setCancelingChange] = useState<string | null>(null);
  const { colors } = useThemeTokens();

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setRequestLoading(true);
    const [familyResult, leaveResult, changeResult] = await Promise.allSettled([
      getMyFamily(token),
      listLeaveRequests(token),
      listMyFamilyChangeRequests(token),
    ]);
    if (familyResult.status === 'fulfilled') {
      setData(familyResult.value);
      setError(null);
    } else {
      setError((familyResult.reason as any)?.message || 'Failed to load my family');
    }
    if (leaveResult.status === 'fulfilled') {
      setLeaveReqs((leaveResult.value?.items || []).filter(item => item.requested_by === user?.id));
    } else {
      setLeaveReqs([]);
    }
    setChangeReqs(changeResult.status === 'fulfilled' ? changeResult.value : []);
    setLoading(false);
    setRequestLoading(false);
  }, [token, user?.id]);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) {
    const msg = /401|403|invalid_token/i.test(error) ? 'You are not signed in or your session expired.' : error;
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding: 16 }}>
        <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.textMuted, textAlign: 'center', marginBottom: 8 }}>{msg}</Text>
          <Text style={{ color: colors.charcoal, textAlign: 'center', fontWeight: '600' }}>No family yet</Text>
        </Card>
      </View>
    );
  }
  const family = data?.family;
  const members = data?.members || [];
  const pendingLeaveReqs = leaveReqs.filter(r => !r.resolved_at && !r.cancelled_at);
  const openLeaveReq = pendingLeaveReqs[0];
  const pendingChangeReqs = changeReqs.filter(r => r.status === 'pending');
  const pendingChangeReq = pendingChangeReqs[0];

  async function handleCreate() {
    if (!token) return;
    try {
      setSubmitting(true);
      await createLeaveRequest(token, desc ? { description: desc } : {});
      setModalOpen(false);
      setDesc('');
      await refresh();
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
      await refresh();
    } catch (e: any) {
      Alert.alert('Cancel failed', e?.message || 'Failed to cancel request');
    } finally {
      setCanceling(null);
    }
  }

  async function handleCancelChange(id: string) {
    if (!token) return;
    try {
      setCancelingChange(id);
      await cancelFamilyChangeRequest(token, id);
      await refresh();
    } catch (e: any) {
      Alert.alert('Cancel failed', e?.message || 'Failed to cancel family change request');
    } finally {
      setCancelingChange(null);
    }
  }

  if (!family) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding: 16 }}>
        <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1, gap: 10 }}>
          <Text style={{ color: colors.textMuted, textAlign: 'center' }}>You are not assigned to a family yet.</Text>
          <Text style={{ color: colors.charcoal, textAlign: 'center', fontWeight: '600' }}>No family yet</Text>
          {pendingChangeReq ? (
            <View style={{ gap: 8 }}>
              <Text style={{ color: colors.charcoal }}>Family change request submitted · Pending</Text>
              <Text style={{ color: colors.textMuted }}>{pendingChangeReq.reason}</Text>
              <Button title={cancelingChange === pendingChangeReq.id ? 'Cancelling…' : 'Cancel family change request'} variant="outline" loading={cancelingChange === pendingChangeReq.id} onPress={() => void handleCancelChange(pendingChangeReq.id)} />
            </View>
          ) : null}
          {pendingLeaveReqs.map(request => (
            <View key={request.id} style={{ gap: 4 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Leave request · {request.cancelled_at ? 'cancelled' : request.resolved_at ? 'resolved' : 'pending'}</Text>
              <Text style={{ color: colors.textMuted }}>{request.description || 'No note provided.'}</Text>
            </View>
          ))}
          {!isGraduated ? (
            !pendingChangeReq ? <Button title="Request a Family" onPress={() => router.push('/(main)/hub/family-change-request' as any)} /> : null
          ) : null}
        </Card>
      </View>
    );
  }

  return (
    <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}>
      <Text style={{ fontSize:20, fontWeight:'600', marginBottom:8, color: colors.charcoal }}>{family.code} {family.name ? `– ${family.name}` : ''}</Text>
      {!isGraduated && !requestLoading ? (
        <View style={{ gap: 10, marginBottom: 12 }}>
          {pendingChangeReqs.map(request => (
            <Card key={request.id} padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 6 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>Family change request · {request.status}</Text>
              <Text style={{ color: colors.textMuted }}>{request.current_family_code || family.code}{request.assigned_family_code ? ` → ${request.assigned_family_code}` : ''}</Text>
              <Text style={{ color: colors.textMuted }}>{request.reason}</Text>
              {request.decision_note ? <Text style={{ color: colors.textMuted }}>Note: {request.decision_note}</Text> : null}
              {request.status === 'pending' ? <Button title={cancelingChange === request.id ? 'Cancelling…' : 'Cancel family change request'} variant="outline" loading={cancelingChange === request.id} disabled={!!cancelingChange} onPress={() => void handleCancelChange(request.id)} /> : null}
            </Card>
          ))}
          {pendingLeaveReqs.map(request => {
            return (
              <Card key={request.id} padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>Leave request · pending</Text>
                <Text style={{ color: colors.textMuted, marginBottom: 8 }}>{request.description || 'No note provided.'}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
                  <TagChip label={`Father ${request.father_approved ? 'approved' : 'pending'}`} tone={request.father_approved ? 'success' : 'neutral'} size="sm" />
                  <TagChip label={`Mother ${request.mother_approved ? 'approved' : 'pending'}`} tone={request.mother_approved ? 'success' : 'neutral'} size="sm" />
                  <TagChip label={`Admin ${request.admin_approved ? 'approved' : 'pending'}`} tone={request.admin_approved ? 'success' : 'neutral'} size="sm" />
                </View>
                <Button title={canceling === request.id ? 'Cancelling…' : 'Cancel leave request'} onPress={() => void handleCancel(request.id)} loading={canceling === request.id} variant="outline" />
              </Card>
            );
          })}
          <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, gap: 8 }}>
            <Text style={{ color: colors.textMuted }}>Need to change or leave your family? Submit a request for approval.</Text>
            {!pendingChangeReq ? <Button title="Request Family Change" onPress={() => router.push('/(main)/hub/family-change-request' as any)} /> : null}
            {!openLeaveReq ? <Button title="Request to leave" variant="outline" onPress={() => setModalOpen(true)} /> : null}
          </Card>
        </View>
      ) : null}
      <FlatList
        data={members}
        keyExtractor={(item) => `${item.student_id}:${item.role}`}
        ListHeaderComponent={<Text style={{ fontWeight:'500', marginBottom:8, color: colors.textMuted }}>Members</Text>}
        renderItem={({ item }) => (
          <View style={{ paddingVertical:8, borderBottomColor: colors.borderSubtle, borderBottomWidth: 1 }}>
            <View style={{ flexDirection:'row', alignItems:'center', marginBottom: 4 }}>
              <TagChip
                label={item.role.charAt(0).toUpperCase() + item.role.slice(1)}
                tone={item.role === 'father' || item.role === 'mother' ? 'accent' : 'neutral'}
                size="sm"
              />
            </View>
            <Text style={{ color: colors.textMuted }}>{item.student_full_name || item.student_id}</Text>
          </View>
        )}
      />

      {/* Create leave request modal */}
      <Modal visible={modalOpen} transparent animationType="fade" onRequestClose={() => setModalOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#0009', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <View style={{ width: '100%', maxWidth: 520, backgroundColor: colors.surface, borderRadius: 16, padding: 16, borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 16, marginBottom: 4 }}>Request to leave</Text>
            <Text style={{ color: colors.textMuted, marginBottom: 12 }}>Optionally share a note for leaders/admins.</Text>
            <TextField
              placeholder="Add a note (optional)"
              value={desc}
              onChangeText={setDesc}
              multiline
              numberOfLines={4}
              style={{ minHeight: 100, textAlignVertical: 'top' }}
            />
            <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'flex-end' }}>
              <Pressable onPress={() => setModalOpen(false)}>
                <Text style={{ color: colors.primary, paddingVertical: 12, paddingHorizontal: 8 }}>Cancel</Text>
              </Pressable>
              <Button title={submitting ? 'Submitting…' : 'Submit request'} onPress={handleCreate} loading={submitting} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
