import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, Pressable, Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import TagChip from '@/components/primitives/TagChip';
import Select from '@/components/primitives/Select';
import { listLeaveRequests, adminDecideLeaveRequest } from '@/services/families';

export default function AdminLeaveRequests() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'pending' | 'closed'>('pending');
  const [decidingId, setDecidingId] = useState<string | null>(null);

  async function load() {
    if (!token) return;
    try {
      setLoading(true);
      const res: any = await listLeaveRequests(token);
      setItems(res?.items || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [token]);

  const filtered = useMemo(() => {
    return items.filter((r) => {
      const isClosed = !!(r.resolved_at || r.cancelled_at);
      return filter === 'pending' ? !isClosed : isClosed;
    });
  }, [items, filter]);

  async function decide(id: string, decision: { admin_approved?: boolean; father_approved?: boolean; mother_approved?: boolean }) {
    if (!token) return;
    try {
      setDecidingId(id);
      await adminDecideLeaveRequest(token, id, decision);
      await load();
    } catch (e: any) {
      Alert.alert('Action failed', e?.message || 'Failed to apply decision');
    } finally {
      setDecidingId(null);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: colors.charcoal }}>Leave Requests</Text>
        <Select
          value={filter}
          onChange={(v) => setFilter(v as 'pending' | 'closed')}
          options={[{ label: 'Pending', value: 'pending' }, { label: 'Closed', value: 'closed' }]}
        />
      </View>
      {loading ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator />
        </View>
      ) : error ? (
        <View style={{ padding: 12 }}>
          <Card padded>
            <Text style={{ color: colors.statusError }}>{error}</Text>
          </Card>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 24 }}
          renderItem={({ item }) => {
            const isClosed = !!(item.resolved_at || item.cancelled_at);
            const pending = !isClosed;
            return (
              <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '600', marginBottom: 4 }}>Request {item.id.slice(0, 8)}…</Text>
                <Text style={{ color: colors.textMuted, marginBottom: 8 }}>{item.description || 'No description'}</Text>
                <View style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
                  <TagChip label={`Father ${item.father_approved ? 'approved' : 'pending'}`} tone={item.father_approved ? 'success' : 'neutral'} size="sm" />
                  <TagChip label={`Mother ${item.mother_approved ? 'approved' : 'pending'}`} tone={item.mother_approved ? 'success' : 'neutral'} size="sm" />
                  <TagChip label={`Admin ${item.admin_approved ? 'approved' : 'pending'}`} tone={item.admin_approved ? 'success' : 'neutral'} size="sm" />
                  {isClosed && (item.cancelled_at ? (
                    <TagChip label="Cancelled" tone="neutral" size="sm" />
                  ) : (
                    <TagChip label="Resolved" tone="success" size="sm" />
                  ))}
                </View>
                {pending ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      title={decidingId === item.id ? 'Approving…' : 'Approve'}
                      onPress={() => {
                        const needsCosign = !(item.father_approved && item.mother_approved);
                        if (needsCosign) {
                          Alert.alert(
                            'Approve without both leaders?',
                            'This will override leader approvals and immediately resolve the request. Continue?',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              { text: 'Approve', style: 'destructive', onPress: () => decide(item.id, { admin_approved: true }) },
                            ]
                          );
                        } else {
                          decide(item.id, { admin_approved: true });
                        }
                      }}
                      loading={decidingId === item.id}
                    />
                    <Button
                      title="Require leaders"
                      variant="outline"
                      onPress={() => decide(item.id, { father_approved: false, mother_approved: false, admin_approved: false })}
                    />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button title="Reopen" variant="outline" onPress={() => decide(item.id, { admin_approved: false })} />
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}
