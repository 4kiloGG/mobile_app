import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ScrollView, View, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import Button from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { previewAllocation, commitAllocation, listStudents, getLeaderCandidates } from '@/services/families';
import { spacing } from '@/theme/spacing';
import { useToast } from '@/components/primitives/Toast';
import Card from '@/components/primitives/Card';
import { StudentSummary } from '@/schemas/student';
import { formatBatchAndYear } from '@/utils/ethiopian-calendar';

// Minimal scaffolding screen (Phase 3 start)
export default function AllocationPreviewScreen(){
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [committing, setCommitting] = useState(false);
  const [students, setStudents] = useState<StudentSummary[]>([]);
  const [assignedIds, setAssignedIds] = useState<Set<string>>(new Set());
  const [namesLoading, setNamesLoading] = useState(false);
  const [freshmenSelected, setFreshmenSelected] = useState<Set<string>>(new Set());
  const [leaderMothers, setLeaderMothers] = useState<string[]>([]);
  const [leaderFathers, setLeaderFathers] = useState<string[]>([]);
  const [apostles, setApostles] = useState<string[]>([]);
  const [showApostles, setShowApostles] = useState(false);
  const [search, setSearch] = useState('');
  const [allowNewFamilies, setAllowNewFamilies] = useState(true);
  const [replaceApostles, setReplaceApostles] = useState(true);

  // Only show unassigned Year-1 students (by computed year_of_study or legacy academic_year)
  const freshmen = useMemo(
    () =>
      students.filter(
        s =>
          (s.year_of_study === 1 ||
            (s.year_of_study == null && (s.academic_year === '1' || s.academic_year === 'freshman'))) &&
          !assignedIds.has(s.id)
      ),
    [students, assignedIds]
  );

  const load = useCallback(async () => {
    if(!token) return;
    setLoading(true);
    setNamesLoading(true);
    try {
      // Fetch all students and leader candidates
      const [stu, lc] = await Promise.all([
        listStudents(token, { limit: 500, search: search || undefined }),
        getLeaderCandidates(token)
      ]);
      setStudents(stu.items || []);
      setLeaderMothers(lc.mothers || []);
      setLeaderFathers(lc.fathers || []);
      setApostles(lc.apostles || []);
      // Fetch assigned family members to filter out assigned freshmen
      // We'll use the /families endpoint to get all families and their members
      const res = await fetch(`${process.env.EXPO_PUBLIC_API_BASE_URL || ''}/families`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const fams = await res.json();
      const ids = new Set<string>();
      (fams.items || []).forEach((fam: any) => {
        (fam.members || []).forEach((m: any) => ids.add(m.user_id || m.student_id));
      });
      setAssignedIds(ids);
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

  const toggleFreshman = useCallback((id: string) => {
    setFreshmenSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const doPreview = async () => {
    if(!token) return;
    if (freshmenSelected.size === 0) { show('Select freshmen first','error'); return; }
    setLoading(true); setPreview(null);
    try {
      const res = await previewAllocation(token, {
        freshmen_ids: Array.from(freshmenSelected),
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
        freshmen_ids: Array.from(freshmenSelected),
        mother_ids: leaderMothers,
        father_ids: leaderFathers,
        apostle_ids: apostles,
        allow_new_families: allowNewFamilies,
        replace_apostles: replaceApostles,
        accepted_preview_hash: preview.hash,
      });
      show('Allocation committed','success');
      setPreview(null); setFreshmenSelected(new Set());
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
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: spacing[5], paddingTop: spacing[10], paddingBottom: spacing[10] }}>
      <Typography variant="headingLg" style={{ marginBottom: spacing[4] }}>Allocation Preview</Typography>
      <Card style={{ marginBottom: spacing[4], backgroundColor: colors.surfaceDepth }}>
        <Typography variant="bodySmMuted">
          <Typography variant="bodySm" style={{ fontWeight: 'bold' }}>What is Allocation?</Typography>{'\n'}
          Assign only new students (e.g., freshmen) and optionally new leaders to existing or new families. Existing family members are not changed. Use this to add newcomers to the current family structure without a full reset.
        </Typography>
      </Card>
      <View style={{ marginBottom: spacing[5] }}>
        <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>1. Select Freshmen (unassigned)</Typography>
        <TextInput
          placeholder="Search freshmen"
            value={search}
          onChangeText={setSearch}
          style={{ borderWidth:1, borderColor: colors.borderSubtle, borderRadius: 10, paddingHorizontal: spacing[3], paddingVertical: spacing[2], marginBottom: spacing[3], color: colors.charcoal, backgroundColor: colors.surfaceDepth }}
        />
        <Card>
          {namesLoading ? (
            <View style={{ padding: 16, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.accent} />
              <Typography variant="bodySmMuted" style={{ marginTop: 8 }}>Loading students...</Typography>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 240 }}>
              {freshmen.map(f => {
                const sel = freshmenSelected.has(f.id);
                return (
                  <Pressable key={f.id} onPress={() => toggleFreshman(f.id)} style={{ paddingVertical: 8, paddingHorizontal: 8, flexDirection:'row', alignItems:'center', backgroundColor: sel ? colors.primary + '22' : 'transparent', borderRadius: 8 }}>
                    <View style={{ flex:1 }}>
                      <Typography variant="bodySm" numberOfLines={1}>{f.full_name || f.id}</Typography>
                      <Typography variant="bodyXs" style={{ opacity:0.6 }}>{[f.department, formatBatchAndYear(f.batch_year, f.year_of_study, f.academic_year)].filter(Boolean).join(' • ')}</Typography>
                    </View>
                    <Typography variant="bodyXs" style={{ color: sel ? colors.primary : colors.textSubtle }}>{sel ? 'Selected' : 'Tap'}</Typography>
                  </Pressable>
                );
              })}
              {freshmen.length === 0 && <Typography variant="bodySmMuted" style={{ padding: 8 }}>No unassigned freshmen found.</Typography>}
            </ScrollView>
          )}
          <Typography variant="bodyXs" style={{ marginTop: 6, opacity:0.7 }}>{freshmenSelected.size} selected</Typography>
        </Card>
      </View>
      <View style={{ marginBottom: spacing[5] }}>
        <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>2. Leader Candidates (read-only)</Typography>
        <Card>
          <Typography variant="bodyXs">Mothers: {leaderMothers.length}</Typography>
          <Typography variant="bodyXs">Fathers: {leaderFathers.length}</Typography>
          <Typography variant="bodyXs">Apostles: {apostles.length}</Typography>
          <View style={{ flexDirection:'row', marginTop: 8, gap: 12 }}>
            <Pressable onPress={() => setAllowNewFamilies(a => !a)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: allowNewFamilies ? colors.primary + '22' : 'transparent' }}>
              <Typography variant="bodyXs">{allowNewFamilies ? '✓ ' : ''}Allow New Families</Typography>
            </Pressable>
            <Pressable onPress={() => setReplaceApostles(a => !a)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth:1, borderColor: colors.borderSubtle, backgroundColor: replaceApostles ? colors.primary + '22' : 'transparent' }}>
              <Typography variant="bodyXs">{replaceApostles ? '✓ ' : ''}Replace Apostles</Typography>
            </Pressable>
            <Pressable onPress={() => setShowApostles(s => !s)} style={{ paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, borderWidth:1, borderColor: colors.borderSubtle }}>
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
      <Button title={loading ? 'Loading...' : '3. Generate Preview'} disabled={loading || freshmenSelected.size===0} onPress={doPreview} />
      {preview && (
        <View style={{ marginTop: spacing[5] }}>
          <Typography variant="headingSm" style={{ marginBottom: spacing[2] }}>Preview Result</Typography>
          {preview.warnings?.length > 0 && (
            <Card>
              {preview.warnings.map((w: string, i: number) => <Typography key={i} variant="bodyXs" style={{ color: colors.accent, marginBottom: 2 }}>{w}</Typography>)}
            </Card>
          )}
          <Typography variant="bodyXs" style={{ opacity:0.7, marginTop: spacing[2] }}>Families: {preview.families_preview?.length || 0} • Seed: {preview.seed}</Typography>
          <Typography variant="bodyXs" style={{ opacity:0.5 }}>Hash: {preview.hash}</Typography>
          <Card>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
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
  );
}

const HeaderCell = ({ label }: { label: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" style={{ fontWeight:'600' }}>{label}</Typography></View>
);
const Cell = ({ text }: { text: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" numberOfLines={1}>{text}</Typography></View>
);
