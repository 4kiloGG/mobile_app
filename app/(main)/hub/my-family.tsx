import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, Modal, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import TagChip from '@/components/primitives/TagChip';
import { useAuth } from '@/contexts/AuthContext';
import { getMyFamily, listLeaveRequests, createLeaveRequest, cancelLeaveRequest } from '@/services/families';
import Button from '@/components/primitives/Button';
import TextField from '@/components/primitives/TextField';

export default function MyFamilyScreen() {
  const { token, isGraduated } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leaveReqs, setLeaveReqs] = useState<any[] | null>(null);
  const [leaveLoading, setLeaveLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [canceling, setCanceling] = useState<string | null>(null);
  const { colors } = useThemeTokens();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await getMyFamily(token!);
        if (mounted) setData(res);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load my family');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  // Load my leave requests
  useEffect(() => {
    let mounted = true;
    if (!token) return;
    (async () => {
      try {
        setLeaveLoading(true);
        const res: any = await listLeaveRequests(token);
        if (!mounted) return;
        const items = res?.items || [];
        setLeaveReqs(items);
      } catch (_) {
        if (mounted) setLeaveReqs([]);
      } finally {
        if (mounted) setLeaveLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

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
  if (!family) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding: 16 }}>
        <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1, gap: 10 }}>
          <Text style={{ color: colors.textMuted, textAlign: 'center' }}>You are not assigned to a family yet.</Text>
          <Text style={{ color: colors.charcoal, textAlign: 'center', fontWeight: '600' }}>No family yet</Text>
          {!isGraduated ? (
            <Button
              title="Request a Family"
              onPress={() => router.push('/(main)/hub/family-change-request' as any)}
            />
          ) : null}
        </Card>
      </View>
    );
  }

  const openReq = (leaveReqs || []).find((r) => !r.resolved_at && !r.cancelled_at);

  async function handleCreate() {
    if (!token) return;
    try {
      setSubmitting(true);
      await createLeaveRequest(token, desc ? { description: desc } : {});
      setModalOpen(false);
      setDesc('');
      // refresh list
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

  return (
    <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}>
      <Text style={{ fontSize:20, fontWeight:'600', marginBottom:8, color: colors.charcoal }}>{family.code} {family.name ? `– ${family.name}` : ''}</Text>
      {/* Leave request banner / action */}
      {isGraduated || leaveLoading ? null : (
        openReq ? (
          <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>Leave request pending</Text>
            <Text style={{ color: colors.textMuted, marginBottom: 8 }}>Waiting for approval. You can cancel while it is pending.</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
              <TagChip label={`Father ${openReq.father_approved ? 'approved' : 'pending'}`} tone={openReq.father_approved ? 'success' : 'neutral'} size="sm" />
              <TagChip label={`Mother ${openReq.mother_approved ? 'approved' : 'pending'}`} tone={openReq.mother_approved ? 'success' : 'neutral'} size="sm" />
              <TagChip label={`Admin ${openReq.admin_approved ? 'approved' : 'pending'}`} tone={openReq.admin_approved ? 'success' : 'neutral'} size="sm" />
            </View>
            <Button
              title={canceling === openReq.id ? 'Cancelling…' : 'Cancel request'}
              onPress={() => handleCancel(openReq.id)}
              loading={canceling === openReq.id}
              variant="outline"
            />
          </Card>
        ) : (
          <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1, gap: 8 }}>
            <Text style={{ color: colors.textMuted }}>Need to change or leave your family? Submit a request for approval.</Text>
            <Button title="Request Family Change" onPress={() => router.push('/(main)/hub/family-change-request' as any)} />
            <Button title="Request to leave" variant="outline" onPress={() => setModalOpen(true)} />
          </Card>
        )
      )}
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
