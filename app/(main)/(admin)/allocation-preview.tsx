import React, { useState, useEffect, useCallback } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useToast } from '@/components/primitives/Toast';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { StudentSummary } from '@/schemas/student';
import { previewAllocation, commitAllocation, listAllUnassignedStudents, getLeaderCandidates } from '@/services/families';
import { spacing } from '@/theme/spacing';
import { formatBatchAndYear } from '@/utils/ethiopian-calendar';

// Minimal scaffolding screen (Phase 3 start)
export default function AllocationPreviewScreen(){
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [committing, setCommitting] = useState(false);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [namesLoading, setNamesLoading] = useState(false);
  const [studentsSelected, setStudentsSelected] = useState<Set<string>>(new Set());
  const [leaderMothers, setLeaderMothers] = useState<string[]>([]);
  const [leaderFathers, setLeaderFathers] = useState<string[]>([]);
  const [apostles, setApostles] = useState<string[]>([]);
  const [showApostles, setShowApostles] = useState(false);
  const [search, setSearch] = useState('');
  const [allowNewFamilies, setAllowNewFamilies] = useState(true);
  const [replaceApostles, setReplaceApostles] = useState(true);

  const load = useCallback(async () => {
    if(!token) return;
    setLoading(true);
    setNamesLoading(true);
    try {
      // Fetch every unassigned student page and the leader candidate lists.
      const [stu, lc] = await Promise.all([
        listAllUnassignedStudents(token, search || undefined),
        getLeaderCandidates(token)
      ]);
      setStudents(stu);
      setLeaderMothers(lc.mothers || []);
      setLeaderFathers(lc.fathers || []);
      setApostles(lc.apostles || []);
      setNamesLoading(false);
    } catch (err: any) {
      let msg = 'Load failed';
      if (err && typeof err === 'object') {
        if (err.detail) msg = err.detail;
        else if (err.message) msg = err.message;
      }
      show(msg, 'error');
      setNamesLoading(false);
    } finally { setLoading(false); }
  }, [token, search, show]);
  useEffect(() => { load(); }, [load]);

  const toggleStudent = useCallback((id: string) => {
    setStudentsSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const doPreview = async () => {
    if(!token) return;
    if (studentsSelected.size === 0) { show('Select unassigned students first','error'); return; }
    setLoading(true); setPreview(null);
    try {
      const res = await previewAllocation(token, {
        freshmen_ids: Array.from(studentsSelected),
        mother_ids: leaderMothers,
        father_ids: leaderFathers,
        apostle_ids: apostles,
        allow_new_families: allowNewFamilies,
        replace_apostles: replaceApostles,
      });
      setPreview(res);
    } catch (err: any) {
      let msg = 'Preview failed';
      if (err && typeof err === 'object') {
        if (err.detail) msg = err.detail;
        else if (err.message) msg = err.message;
      }
      show(msg, 'error');
    } finally { setLoading(false); }
  };

  const doCommit = async () => {
    if(!token || !preview?.hash) return;
    setCommitting(true);
    try {
      await commitAllocation(token, {
        freshmen_ids: Array.from(studentsSelected),
        mother_ids: leaderMothers,
        father_ids: leaderFathers,
        apostle_ids: apostles,
        allow_new_families: allowNewFamilies,
        replace_apostles: replaceApostles,
        accepted_preview_hash: preview.hash,
      });
      show('Allocation committed','success');
      setPreview(null); setStudentsSelected(new Set());
      await load();
    } catch (err: any) {
      let msg = 'Commit failed';
      if (err && typeof err === 'object') {
        if (err.detail) msg = err.detail;
        else if (err.message) msg = err.message;
      }
      show(msg, 'error');
    } finally { setCommitting(false); }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Allocation Preview"
        subtitle="Assign unassigned students to families"
        icon="git-branch-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing[5], paddingBottom: spacing[10] }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card style={{ marginBottom: spacing[4], backgroundColor: colors.surfaceDepth }}>
          <Typography variant="bodySmMuted">
            <Typography variant="bodySm" style={{ fontWeight: 'bold' }}>What is Allocation?</Typography>{'\n'}
            Assign students who are not currently in a family, and optionally add new leaders to existing or new families. Existing family members are not changed. Use this to add unassigned students to the current family structure without a full reset.
          </Typography>
        </Card>
        <View style={{ marginBottom: spacing[5] }}>
          <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>1. Select Unassigned Students</Typography>
          <TextInput
            accessibilityLabel="Search unassigned students"
            placeholder="Search unassigned students"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={{ borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: 10, paddingHorizontal: spacing[3], paddingVertical: spacing[2], marginBottom: spacing[3], color: colors.charcoal, backgroundColor: colors.surfaceDepth }}
          />
          <Card>
            {namesLoading ? (
              <View style={{ padding: 12 }}>
                <ListSkeleton count={3} />
              </View>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 240 }}>
                {students.map(f => {
                  const sel = studentsSelected.has(f.id);
                  return (
                    <Pressable
                      key={f.id}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: sel }}
                      onPress={() => toggleStudent(f.id)}
                      style={{ paddingVertical: 8, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: sel ? colors.primary + '22' : 'transparent', borderRadius: 8 }}
                    >
                      <View style={{ flex: 1 }}>
                        <Typography variant="bodySm" numberOfLines={1}>{f.full_name || f.id}</Typography>
                        <Typography variant="bodyXs" style={{ opacity: 0.6 }}>{[f.department, formatBatchAndYear(f.batch_year, f.year_of_study, f.academic_year)].filter(Boolean).join(' • ')}</Typography>
                      </View>
                      <Typography variant="bodyXs" style={{ color: sel ? colors.primary : colors.textSubtle }}>{sel ? 'Selected' : 'Tap'}</Typography>
                    </Pressable>
                  );
                })}
                {students.length === 0 && <Typography variant="bodySmMuted" style={{ padding: 8 }}>No unassigned students found.</Typography>}
              </ScrollView>
            )}
            <Typography variant="bodyXs" style={{ marginTop: 6, opacity: 0.7 }}>{studentsSelected.size} selected</Typography>
          </Card>
        </View>
        <View style={{ marginBottom: spacing[5] }}>
          <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>2. Leader Candidates (read-only)</Typography>
          <Card>
            <Typography variant="bodyXs">Mothers: {leaderMothers.length}</Typography>
            <Typography variant="bodyXs">Fathers: {leaderFathers.length}</Typography>
            <Typography variant="bodyXs">Apostles: {apostles.length}</Typography>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8, gap: 12 }}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: allowNewFamilies }}
                onPress={() => setAllowNewFamilies(a => !a)}
                style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: allowNewFamilies ? colors.primary + '22' : 'transparent' }}
              >
                <Typography variant="bodyXs">{allowNewFamilies ? '✓ ' : ''}Allow New Families</Typography>
              </Pressable>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: replaceApostles }}
                onPress={() => setReplaceApostles(a => !a)}
                style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: replaceApostles ? colors.primary + '22' : 'transparent' }}
              >
                <Typography variant="bodyXs">{replaceApostles ? '✓ ' : ''}Replace Apostles</Typography>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowApostles(s => !s)}
                style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.borderSubtle }}
              >
                <Typography variant="bodyXs">{showApostles ? 'Hide' : 'Show'} Apostles</Typography>
              </Pressable>
            </View>
          {showApostles && (
            <View style={{ marginTop: 8 }}>
              <Typography variant="bodyXs" style={{ opacity:0.7 }} numberOfLines={3}>{apostles.join(', ') || 'None'}</Typography>
            </View>
          )}
        </Card>
      </View>
      <Button title={loading ? 'Loading...' : '3. Generate Preview'} disabled={loading || studentsSelected.size===0} onPress={doPreview} />
      {preview && (
        <View style={{ marginTop: spacing[5] }}>
          <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>Preview Result</Typography>
          {preview.warnings?.length > 0 && (
            <Card>
              {preview.warnings.map((w: string, i: number) => <Typography key={i} variant="bodyXs" style={{ color: colors.primary, marginBottom: 2 }}>{w}</Typography>)}
            </Card>
          )}
          <Typography variant="bodyXs" style={{ opacity:0.7, marginTop: spacing[2] }}>Families: {preview.families_preview?.length || 0} • Seed: {preview.seed}</Typography>
          <Typography variant="bodyXs" style={{ opacity:0.5 }}>Hash: {preview.hash}</Typography>
          <Card>
            <ScrollView keyboardShouldPersistTaps="handled" horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ paddingVertical: 4 }}>
                <View style={{ flexDirection:'row', paddingVertical: 6 }}>
                  <HeaderCell label="Code" />
                  <HeaderCell label="Current" />
                  <HeaderCell label="Added" />
                  <HeaderCell label="Projected" />
                  <HeaderCell label="Parents" />
                  {replaceApostles && <HeaderCell label="Apostle" />}
                </View>
                {preview.families_preview.map((f: any) => (
                  <View key={f.code} style={{ flexDirection:'row', paddingVertical: 4, borderTopWidth:1, borderColor: colors.borderSubtle }}>
                    <Cell text={f.code + (f.new_family ? '*' : '')} />
                    <Cell text={String(f.current_size_before)} />
                    <Cell text={String(f.added_freshmen_ids.length)} />
                    <Cell text={String(f.projected_size_after)} />
                    <Cell text={[f.mother_id, f.father_id].filter(Boolean).join('/') || '-'} />
                    {replaceApostles && <Cell text={f.apostle_id || '-'} />}
                  </View>
                ))}
              </View>
            </ScrollView>
          </Card>
        </View>
      )}
        <View style={{ marginTop: spacing[6] }}>
          <Button title={committing ? 'Committing...' : '4. Commit Allocation'} disabled={!preview?.hash || committing} onPress={doCommit} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const HeaderCell = ({ label }: { label: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" style={{ fontWeight:'600' }}>{label}</Typography></View>
);
const Cell = ({ text }: { text: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" numberOfLines={1}>{text}</Typography></View>
);
