import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import CandidateSelectionList, { RoleCategory } from '@/components/composite/family/CandidateSelectionList';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useToast } from '@/components/primitives/Toast';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getLeaderCandidates, listAllStudents, saveLeaderCandidates } from '@/services/families';
import { spacing } from '@/theme/spacing';

const yearOptions = {
  mother: [
    { label: '2nd', value: '2' },
    { label: '3rd', value: '3' },
    { label: '4th', value: '4' },
    { label: 'All', value: 'all' },
  ],
  father: [
    { label: '2nd', value: '2' },
    { label: '3rd', value: '3' },
    { label: '4th', value: '4' },
    { label: 'All', value: 'all' },
  ],
  apostle: [
    { label: '4th', value: '4' },
    { label: '3rd', value: '3' },
    { label: '2nd', value: '2' },
    { label: 'All', value: 'all' },
  ],
};
const defaultYear = { mother: '2', father: '2', apostle: '4' };

export default function CandidateSelectionScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [activeRole, setActiveRole] = useState<RoleCategory>('mother');
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<any[]>([]);
  const [yearFilter, setYearFilter] = useState<{ [k in RoleCategory]: string }>({ ...defaultYear });
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState({
    mother: new Set<string>(),
    father: new Set<string>(),
    apostle: new Set<string>(),
  });
  const [search, setSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isInitialMountRef = useRef(true);
  const { show } = useToast();
  const originalRef = useRef<{ mother: Set<string>; father: Set<string>; apostle: Set<string> } | null>(null);

  const load = useCallback(
    async (searchTerm: string) => {
      if (!token) return;
      setLoading(true);
      try {
        const [stu, lc] = await Promise.all([
          listAllStudents(token, { search: searchTerm.trim() || undefined }),
          getLeaderCandidates(token),
        ]);
        setStudents(stu || []);
        const nextSelected = {
          mother: new Set<string>(lc.mothers || []),
          father: new Set<string>(lc.fathers || []),
          apostle: new Set<string>(lc.apostles || []),
        };
        setSelected(nextSelected);
        originalRef.current = {
          mother: new Set<string>(nextSelected.mother),
          father: new Set<string>(nextSelected.father),
          apostle: new Set<string>(nextSelected.apostle),
        };
      } catch (e: any) {
        let msg = 'Failed to load students';
        if (e && typeof e === 'object') {
          if (e.detail) msg = e.detail;
          else if (e.message) msg = e.message;
        }
        show(msg, 'error');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, show],
  );

  // Single effect: fetch immediately on mount, debounce subsequent search changes.
  useEffect(() => {
    if (!token) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      void load(search);
      return;
    }

    debounceRef.current = setTimeout(() => {
      void load(search);
    }, 320);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search, token, load]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(search);
  }, [load, search]);

  const toggle = useCallback((id: string, role: RoleCategory) => {
    setSelected(prev => {
      const next = { ...prev, [role]: new Set(prev[role]) } as typeof prev;
      if (next[role].has(id)) {
        next[role].delete(id);
      } else {
        (['mother', 'father', 'apostle'] as RoleCategory[]).forEach(r => {
          if (r !== role) next[r].delete(id);
        });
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
        apostle_ids: Array.from(selected.apostle),
      });
      show('Candidates saved', 'success');
      originalRef.current = {
        mother: new Set(selected.mother),
        father: new Set(selected.father),
        apostle: new Set(selected.apostle),
      };
    } catch (e: any) {
      let msg = 'Failed to save candidates';
      if (e && typeof e === 'object') {
        if (e.detail) msg = e.detail;
        else if (e.message) msg = e.message;
      }
      show(msg, 'error');
    } finally {
      setSaving(false);
    }
  }, [token, selected, show]);

  const dirty = useMemo(() => {
    if (!originalRef.current) return false;
    const roles: RoleCategory[] = ['mother', 'father', 'apostle'];
    return roles.some(r => {
      const orig = originalRef.current![r];
      const cur = selected[r];
      if (orig.size !== cur.size) return true;
      for (const id of cur) if (!orig.has(id)) return true;
      return false;
    });
  }, [selected]);

  const roleCounts = {
    mother: selected.mother.size,
    father: selected.father.size,
    apostle: selected.apostle.size,
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const id = s.id;
      if (activeRole === 'mother' && selected.father.has(id)) return false;
      if (activeRole === 'mother' && selected.apostle.has(id)) return false;
      if (activeRole === 'father' && selected.mother.has(id)) return false;
      if (activeRole === 'father' && selected.apostle.has(id)) return false;
      if (activeRole === 'apostle' && (selected.mother.has(id) || selected.father.has(id))) return false;
      if (activeRole === 'mother' && s.gender && s.gender.toLowerCase() !== 'female') return false;
      const year = yearFilter[activeRole];
      if (year !== 'all') {
        if (s.year_of_study != null) {
          if (String(s.year_of_study) !== year) return false;
        } else if (s.academic_year && s.academic_year !== year) {
          return false;
        }
      }
      return true;
    });
  }, [students, selected, activeRole, yearFilter]);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Leader Candidates"
        subtitle="Select eligible mothers, fathers & apostles"
        icon="ribbon-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1, backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: spacing[5], paddingBottom: spacing[10] }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card style={{ marginBottom: spacing[4], backgroundColor: colors.surfaceDepth }}>
          <Typography variant="bodySmMuted">
            <Typography variant="bodySm" style={{ fontWeight: 'bold' }}>What is this?</Typography>{'\n'}
            Select which students are eligible to be mothers, fathers, or apostles for the next shuffle or allocation. Each student can only have one role at a time.
          </Typography>
        </Card>

        <TextInput
          placeholder="Search students"
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          accessibilityLabel="Search students"
          style={{
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            borderRadius: 12,
            paddingHorizontal: spacing[3],
            paddingVertical: spacing[2],
            marginBottom: spacing[4],
            color: colors.charcoal,
            backgroundColor: colors.surfaceDepth,
          }}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          onSubmitEditing={() => void load(search)}
        />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginBottom: spacing[3] }}>
          {(['mother', 'father', 'apostle'] as RoleCategory[]).map(role => {
            const active = activeRole === role;
            return (
              <Pressable
                key={role}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${role} role filter`}
                onPress={() => setActiveRole(role)}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingVertical: 6,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  backgroundColor: active ? colors.primary : 'transparent',
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <Typography
                  variant="bodyXs"
                  style={{ color: active ? colors.primaryContrast : colors.primary, fontWeight: '600' }}
                >
                  {role.charAt(0).toUpperCase() + role.slice(1)} ({roleCounts[role]})
                </Typography>
              </Pressable>
            );
          })}
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing[3], alignItems: 'center' }}>
          {yearOptions[activeRole].map(opt => {
            const active = yearFilter[activeRole] === opt.value;
            return (
              <Pressable
                key={opt.value}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Filter ${activeRole} by year ${opt.label}`}
                onPress={() => setYearFilter(f => ({ ...f, [activeRole]: opt.value }))}
                style={{
                  minHeight: 36,
                  justifyContent: 'center',
                  paddingVertical: 6,
                  paddingHorizontal: 12,
                  borderRadius: 10,
                  backgroundColor: active ? colors.primary : 'transparent',
                  borderWidth: 1,
                  borderColor: colors.primary,
                }}
              >
                <Typography
                  variant="bodyXs"
                  style={{ color: active ? colors.primaryContrast : colors.primary, fontWeight: '600' }}
                >
                  {opt.label}
                </Typography>
              </Pressable>
            );
          })}
        </View>

        <CandidateSelectionList
          students={filteredStudents}
          selected={selected}
          activeRole={activeRole}
          onToggle={toggle}
          loading={loading}
        />

        <View
          accessible
          accessibilityLabel={`Current selections. Mothers ${roleCounts.mother}, Fathers ${roleCounts.father}, Apostles ${roleCounts.apostle}. ${dirty ? 'Unsaved changes' : 'No changes'}.`}
          style={{ marginTop: spacing[3] }}
        >
          <Typography variant="bodyXs" style={{ opacity: 0.7 }}>
            Selected – Mothers {roleCounts.mother}, Fathers {roleCounts.father}, Apostles {roleCounts.apostle}
            {dirty ? ' *' : ''}
          </Typography>
        </View>

        <View style={{ marginTop: spacing[4] }}>
          <Button
            disabled={saving || !dirty}
            onPress={doSave}
            loading={saving}
            title={saving ? 'Saving...' : dirty ? 'Save Candidates' : 'No Changes'}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
