import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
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
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { GraduationCandidate } from '@/schemas/graduation';
import type { StudentSummary } from '@/schemas/student';
import { listAllStudents } from '@/services/families';
import {
  getGraduationSettings,
  listEligibleForGraduation,
  reinstateStudent,
  runGraduation,
  updateGraduationSettings,
} from '@/services/graduation';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export default function AdminGraduationScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [programLengthInput, setProgramLengthInput] = useState('5');
  const [ecYear, setEcYear] = useState<number | null>(null);
  const [eligible, setEligible] = useState<GraduationCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [graduated, setGraduated] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const [settings, elig, gradList] = await Promise.all([
        getGraduationSettings(token),
        listEligibleForGraduation(token),
        listAllStudents(token, { account_status: 'graduated' }),
      ]);
      setProgramLengthInput(String(settings.program_length_years));
      setEcYear(elig.ec_year);
      setEligible(elig.items);
      setGraduated(gradList || []);
      setSelectedIds(prev => prev.filter(id => elig.items.some(i => i.student_id === id)));
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load graduation data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSelected = (studentId: string) => {
    setSelectedIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId],
    );
  };

  const handleSaveSettings = async () => {
    if (!token) return;
    const num = Number(programLengthInput.trim());
    if (!Number.isInteger(num) || num < 1 || num > 10) {
      Alert.alert('Invalid value', 'Program length must be a whole number between 1 and 10.');
      return;
    }
    setBusy(true);
    try {
      await updateGraduationSettings(token, num);
      await load();
      Alert.alert('Saved', `Program length updated to ${num} years.`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to update program length');
    } finally {
      setBusy(false);
    }
  };

  const handleGraduate = async (ids?: string[]) => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await runGraduation(token, ids && ids.length > 0 ? { student_ids: ids } : {});
      setSelectedIds([]);
      await load();
      Alert.alert('Graduation complete', `Graduated ${res.graduated_count} student(s).`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to run graduation');
    } finally {
      setBusy(false);
    }
  };

  const handleReinstate = async (studentId: string) => {
    if (!token) return;
    setBusy(true);
    try {
      await reinstateStudent(token, studentId);
      await load();
      Alert.alert('Reinstated', 'Student account restored to active.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to reinstate student');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Graduation"
        subtitle={ecYear != null ? `Current E.C. year: ${ecYear}` : 'Configure program length & graduate students'}
        icon="school-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: horizontalPad, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Card padded style={{ gap: 10 }}>
          <Typography variant="headingSm">Program Length (Years)</Typography>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <TextInput
              value={programLengthInput}
              onChangeText={setProgramLengthInput}
              keyboardType="number-pad"
              accessibilityLabel="Program length years"
              style={{
                flex: 1,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
                borderRadius: 8,
                padding: 10,
                backgroundColor: colors.surfaceAlt,
                color: colors.charcoal,
              }}
            />
            <Button title="Save" onPress={() => void handleSaveSettings()} disabled={busy} />
          </View>
          {ecYear != null ? (
            <Typography variant="bodySmMuted">Current E.C. year: {ecYear}</Typography>
          ) : null}
        </Card>

        {loading && !loaded ? (
          <ListSkeleton count={3} />
        ) : error && !loaded ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : (
          <>
            <Card padded style={{ gap: 10 }}>
              <Typography variant="headingSm">Eligible Students ({eligible.length})</Typography>
              {eligible.length === 0 ? (
                <EmptyState
                  icon="school-outline"
                  title="No eligible students"
                  description="No active students are currently eligible for graduation."
                />
              ) : (
                <>
                  {eligible.map(cand => {
                    const checked = selectedIds.includes(cand.student_id);
                    return (
                      <Pressable
                        key={cand.student_id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked }}
                        accessibilityLabel={cand.full_name || cand.student_id}
                        onPress={() => toggleSelected(cand.student_id)}
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          paddingVertical: 10,
                          borderTopWidth: 1,
                          borderTopColor: colors.borderSubtle,
                          gap: 10,
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Typography variant="body">{cand.full_name || cand.student_id}</Typography>
                          <Typography variant="bodySmMuted">
                            {formatMemberIdentity(cand.member_id, cand.batch_year, cand.year_of_study) || 'No batch'}
                          </Typography>
                        </View>
                        <StatusBadge
                          label={checked ? 'Selected' : 'Select'}
                          tone={checked ? 'success' : 'neutral'}
                        />
                      </Pressable>
                    );
                  })}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 4 }}>
                    <Button
                      title={`Graduate Selected (${selectedIds.length})`}
                      disabled={busy || selectedIds.length === 0}
                      onPress={() => void handleGraduate(selectedIds)}
                    />
                    <Button
                      title="Graduate All Eligible"
                      variant="outline"
                      disabled={busy}
                      onPress={() => void handleGraduate()}
                    />
                  </View>
                </>
              )}
            </Card>

            <Card padded style={{ gap: 10 }}>
              <Typography variant="headingSm">Graduated Students ({graduated.length})</Typography>
              {graduated.length === 0 ? (
                <EmptyState
                  icon="ribbon-outline"
                  title="No graduated students"
                  description="No graduated students yet."
                />
              ) : (
                graduated.map(s => (
                  <View
                    key={s.id}
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingVertical: 10,
                      borderTopWidth: 1,
                      borderTopColor: colors.borderSubtle,
                      gap: 10,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Typography variant="body">{s.full_name || s.id}</Typography>
                      <Typography variant="bodySmMuted">
                        {formatMemberIdentity(s.member_id, s.batch_year, s.year_of_study) || 'No batch'}
                        {s.graduated_ec_year != null ? ` · Graduated ${s.graduated_ec_year} E.C.` : ''}
                      </Typography>
                    </View>
                    <Button
                      title="Reinstate"
                      variant="outline"
                      disabled={busy}
                      onPress={() => void handleReinstate(s.id)}
                    />
                  </View>
                ))
              )}
            </Card>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
