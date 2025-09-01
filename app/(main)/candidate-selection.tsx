import React, { useEffect, useState, useCallback } from 'react';
import { View, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { spacing } from '@/theme/spacing';
import { listStudents, getLeaderCandidates, saveLeaderCandidates } from '@/services/families';
import CandidateSelectionList, { RoleCategory } from '@/components/composite/family/CandidateSelectionList';
import Button from '@/components/primitives/Button';

export default function CandidateSelectionScreen() {
  const { token } = useAuth();
  const [activeRole, setActiveRole] = useState<RoleCategory>('mother');
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState({ mother: new Set<string>(), father: new Set<string>(), apostle: new Set<string>() });

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [stu, lc] = await Promise.all([
        listStudents(token, { limit: 100 }),
        getLeaderCandidates(token)
      ]);
      setStudents(stu.items || []);
      setSelected({
        mother: new Set(lc.mothers || []),
        father: new Set(lc.fathers || []),
        apostle: new Set(lc.apostles || []),
      });
    } catch (e) {
      // noop for now
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, [load]);

  const toggle = useCallback((id: string, role: RoleCategory) => {
    setSelected(prev => {
      const next = { ...prev, [role]: new Set(prev[role]) } as typeof prev;
      if (next[role].has(id)) next[role].delete(id); else next[role].add(id);
      return next;
    });
  }, []);

  const doSave = useCallback(async () => {
    if (!token) return;
    setSaving(true);
    try {
      await saveLeaderCandidates(token, {
        mother_ids: Array.from(selected.mother),
        father_ids: Array.from(selected.father),
        apostle_ids: Array.from(selected.apostle)
      });
    } finally { setSaving(false); }
  }, [token, selected]);

  const roleCounts = {
    mother: selected.mother.size,
    father: selected.father.size,
    apostle: selected.apostle.size,
  };

  return (
    <ScrollView style={{ flex:1 }} contentContainerStyle={{ paddingBottom: spacing[10], paddingHorizontal: spacing[5] }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}> 
      <View style={{ paddingTop: spacing[10], marginBottom: spacing[6] }}>
        <Typography variant="headingLg" style={{ marginBottom: spacing[1] }}>Leader Candidates</Typography>
        <Typography variant="bodySmMuted">Select mother, father and apostle candidates.</Typography>
      </View>
      <View style={{ flexDirection: 'row', marginBottom: spacing[4] }}>
        {(['mother','father','apostle'] as RoleCategory[]).map(role => (
          <Pressable key={role} onPress={() => setActiveRole(role)} style={{ marginRight: spacing[2], paddingVertical: spacing[1], paddingHorizontal: spacing[2], borderRadius: 999, backgroundColor: activeRole === role ? '#1B4332' : 'transparent', borderWidth: 1, borderColor: '#1B4332' }}>
            <Typography variant="bodyXs" style={{ color: activeRole === role ? 'white' : '#1B4332' }}>{role.charAt(0).toUpperCase()+role.slice(1)} ({roleCounts[role]})</Typography>
          </Pressable>
        ))}
      </View>
      <CandidateSelectionList students={students} selected={selected} activeRole={activeRole} onToggle={toggle} loading={loading} />
      <View style={{ marginTop: spacing[4] }}>
        <Button disabled={saving} onPress={doSave} loading={saving} title={saving ? 'Saving...' : 'Save Candidates'} />
      </View>
    </ScrollView>
  );
}
