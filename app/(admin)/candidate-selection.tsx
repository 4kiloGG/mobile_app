import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, ScrollView, RefreshControl, Pressable, TextInput } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { spacing } from '@/theme/spacing';
import { listStudents, getLeaderCandidates, saveLeaderCandidates } from '@/services/families';
import CandidateSelectionList, { RoleCategory } from '@/components/composite/family/CandidateSelectionList';
import Button from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useToast } from '@/components/primitives/Toast';

export default function CandidateSelectionScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [activeRole, setActiveRole] = useState<RoleCategory>('mother');
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState({ mother: new Set<string>(), father: new Set<string>(), apostle: new Set<string>() });
  const [search, setSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { show } = useToast();

  const load = useCallback(async (overrideSearch?: string) => {
    if (!token) return;
    setLoading(true);
    try {
      const [stu, lc] = await Promise.all([
        listStudents(token, { limit: 100, search: (overrideSearch ?? search) || undefined }),
        getLeaderCandidates(token)
      ]);
      setStudents(stu.items || []);
      setSelected({
        mother: new Set(lc.mothers || []),
        father: new Set(lc.fathers || []),
        apostle: new Set(lc.apostles || []),
      });
    } catch (e) {
      show('Failed to load students', 'error');
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [token, search, show]);

  useEffect(() => { load(); }, [load]);
  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, [load]);

  useEffect(() => {
    if (!token) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load(); }, 320);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [search, token, load]);

  const toggle = useCallback((id: string, role: RoleCategory) => {
    setSelected(prev => {
      const next = { ...prev, [role]: new Set(prev[role]) } as typeof prev;
      if (next[role].has(id)) next[role].delete(id); else {
        // exclusivity across roles
        // remove id from other role sets to enforce one-role rule
        (['mother','father','apostle'] as RoleCategory[]).forEach(r => { if (r !== role) next[r].delete(id); });
        next[role].add(id);
      }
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
      show('Candidates saved', 'success');
    } finally { setSaving(false); }
  }, [token, selected, show]);

  const roleCounts = {
    mother: selected.mother.size,
    father: selected.father.size,
    apostle: selected.apostle.size,
  };

  return (
    <ScrollView style={{ flex:1 }} contentContainerStyle={{ paddingBottom: spacing[10], paddingHorizontal: spacing[5] }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}> 
      <View style={{ paddingTop: spacing[10], marginBottom: spacing[6] }}>
        <Typography variant="headingLg" style={{ marginBottom: spacing[1] }}>Leader Candidates</Typography>
        <Typography variant="bodySmMuted">Select candidates and save. One role per student enforced.</Typography>
      </View>
      <TextInput
        placeholder="Search students"
        value={search}
        onChangeText={setSearch}
        accessibilityLabel="Search students"
        style={{
          borderWidth:1,
          borderColor: colors.borderSubtle,
          borderRadius: 12,
          paddingHorizontal: spacing[3],
          paddingVertical: spacing[2],
          marginBottom: spacing[4],
          color: colors.charcoal,
          backgroundColor: colors.surfaceDepth
        }}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={() => load(search)}
      />
      <View style={{ flexDirection: 'row', marginBottom: spacing[4] }}>
        {(['mother','father','apostle'] as RoleCategory[]).map(role => {
          const active = activeRole === role;
          return (
            <Pressable key={role} accessibilityRole="button" accessibilityLabel={`${role} role filter`} onPress={() => setActiveRole(role)} style={{ marginRight: spacing[2], paddingVertical: spacing[1], paddingHorizontal: spacing[2], borderRadius: 999, backgroundColor: active ? colors.primary : 'transparent', borderWidth: 1, borderColor: colors.primary }}>
              <Typography variant="bodyXs" style={{ color: active ? colors.primaryContrast : colors.primary }}>{role.charAt(0).toUpperCase()+role.slice(1)} ({roleCounts[role]})</Typography>
            </Pressable>
          );
        })}
      </View>
      <CandidateSelectionList students={students} selected={selected} activeRole={activeRole} onToggle={toggle} loading={loading} />
      <View style={{ marginTop: spacing[4] }}>
        <Button disabled={saving} onPress={doSave} loading={saving} title={saving ? 'Saving...' : 'Save Candidates'} />
      </View>
    </ScrollView>
  );
}
