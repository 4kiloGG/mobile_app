import React, { useState, useRef, useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';

import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useToast } from '@/components/primitives/Toast';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { autoShufflePreview, autoShuffleCommit, listAllStudents } from '@/services/families';
import { spacing } from '@/theme/spacing';

export default function AutoShuffleScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [previewTime, setPreviewTime] = useState<number | null>(null);
  const [committing, setCommitting] = useState(false);
  const [seed, setSeed] = useState<string | null>(null);
  const [nameMap, setNameMap] = useState<Record<string, string>>({});
  const [namesLoading, setNamesLoading] = useState(false);
  const previewTimeout = 30 * 1000; // 30 seconds
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const doPreview = async () => {
    if (!token) return;
    const newSeed = Date.now().toString();
    setSeed(newSeed);
    setLoading(true); setPreview(null); setPreviewTime(null); setNameMap({});
    try {
      const res = await autoShufflePreview(token, newSeed);
      setPreview(res);
      setPreviewTime(Date.now());
      // Collect all unique student IDs (leaders + members)
      const ids = new Set<string>();
      res.families_preview.forEach((fam: any) => {
        if (fam.mother_id) ids.add(fam.mother_id);
        if (fam.father_id) ids.add(fam.father_id);
        (fam.member_ids || []).forEach((id: string) => ids.add(id));
      });
      setNamesLoading(true);
      const allStudents = await listAllStudents(token);
      // Build map of id -> name
      const map: Record<string, string> = {};
      (allStudents || []).forEach((stu: any) => {
        if (ids.has(stu.id)) map[stu.id] = stu.full_name || stu.id;
      });
      setNameMap(map);
      setNamesLoading(false);
    } catch (err: any) {
      let msg = 'Preview failed';
      if (err && typeof err === 'object') {
        if (err.detail) msg = err.detail;
        else if (err.message) msg = err.message;
      }
      show(msg, 'error');
      setNamesLoading(false);
    }
    finally { setLoading(false); }
  };

  const doCommit = async () => {
    if (!token || !preview?.hash || !seed) return;
    if (!previewTime || Date.now() - previewTime > previewTimeout) {
      show('Preview is stale. Please preview again before committing.', 'error');
      setPreview(null); setPreviewTime(null); setSeed(null);
      return;
    }
    setCommitting(true);
    try {
      await autoShuffleCommit(token, { accepted_preview_hash: preview.hash, seed: preview.seed });
      show('Auto-shuffle committed', 'success');
      setPreview(null); setPreviewTime(null); setSeed(null);
    } catch (err: any) {
      let msg = 'Commit failed';
      if (err && typeof err === 'object') {
        if (err.detail) msg = err.detail;
        else if (err.message) msg = err.message;
      }
      show(msg, 'error');
    } finally { setCommitting(false); }
  };

  // Clear preview on unmount or screen focus (if using navigation)
  useEffect(() => {
    return () => {
      setPreview(null); setPreviewTime(null); setSeed(null);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Auto-Shuffle Families"
        subtitle="Balanced automatic family assignment"
        icon="shuffle-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing[5], paddingBottom: spacing[10] }}
        showsVerticalScrollIndicator={false}
      >
        <Card style={{ marginBottom: spacing[4], backgroundColor: colors.surfaceDepth }}>
          <Typography variant="bodySmMuted">
            <Typography variant="bodySm" style={{ fontWeight: 'bold' }}>What is Auto-Shuffle?</Typography>{'\n'}
            Automatically assign all unassigned freshmen and new leaders to new families, balanced by gender. No manual selection needed—just preview and commit. Use this for a quick, automated assignment at the start of a year.
          </Typography>
        </Card>
      <Button title={loading ? 'Loading...' : '1. Preview Auto-Shuffle'} disabled={loading} onPress={doPreview} />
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
            {namesLoading ? (
              <View style={{ padding: 12 }}>
                <ListSkeleton count={3} />
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={{ paddingVertical: 4 }}>
                  <View style={{ flexDirection:'row', paddingVertical: 6 }}>
                    <HeaderCell label="Code" />
                    <HeaderCell label="Leaders" />
                    <HeaderCell label="Members" />
                    <HeaderCell label="Gender Mix" />
                    <HeaderCell label="Dept Mix" />
                  </View>
                  {preview.families_preview.map((f: any) => (
                    <View key={f.temp_code} style={{ flexDirection:'row', paddingVertical: 4, borderTopWidth:1, borderColor: colors.borderSubtle }}>
                      <Cell text={f.temp_code} />
                      <Cell text={[
                        f.mother_id ? nameMap[f.mother_id] : null,
                        f.father_id ? nameMap[f.father_id] : null
                      ].filter(Boolean).join(' / ') || '-'} />
                      <Cell text={f.member_ids && f.member_ids.length > 0 ? f.member_ids.map((id: string) => nameMap[id] || id).join(', ') : '-'} />
                      <Cell text={f.gender_mix ? Object.entries(f.gender_mix).map(([g, n]) => `${g[0].toUpperCase()}: ${n}`).join(', ') : '-'} />
                      <Cell text={f.dept_mix ? Object.entries(f.dept_mix).map(([d, n]) => `${d}: ${n}`).join(', ') : '-'} />
                    </View>
                  ))}
                </View>
              </ScrollView>
            )}
          </Card>
        </View>
      )}
      <View style={{ marginTop: spacing[6] }}>
        <Button
          title={committing ? 'Committing...' : '2. Commit Auto-Shuffle'}
          disabled={!preview?.hash || committing || !previewTime || (Date.now() - previewTime > previewTimeout)}
          onPress={doCommit}
        />
        {preview?.hash && previewTime && (Date.now() - previewTime > previewTimeout) && (
          <Typography variant="bodyXs" style={{ color: colors.primary, marginTop: 8 }}>
            Preview is stale. Please preview again before committing.
          </Typography>
        )}
      </View>
      </ScrollView>
    </View>
  );
}

const HeaderCell = ({ label }: { label: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" style={{ fontWeight:'600' }}>{label}</Typography></View>
);
const Cell = ({ text }: { text: string }) => (
  <View style={{ width: 110, paddingHorizontal: 8 }}><Typography variant="bodyXs" numberOfLines={1}>{text}</Typography></View>
);
