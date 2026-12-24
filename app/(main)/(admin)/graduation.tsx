import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Typography } from '@/components/primitives/Typography';
import {
  getGraduationSettings,
  listEligibleForGraduation,
  reinstateStudent,
  runGraduation,
  updateGraduationSettings,
} from '@/services/graduation';
import { listStudents } from '@/services/families';
import type { GraduationCandidate } from '@/schemas/graduation';
import type { StudentSummary } from '@/schemas/student';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export default function AdminGraduationScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const [programLengthInput, setProgramLengthInput] = useState('5');
  const [ecYear, setEcYear] = useState<number | null>(null);
  const [eligible, setEligible] = useState<GraduationCandidate[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [graduated, setGraduated] = useState<StudentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [settings, elig, gradList] = await Promise.all([
        getGraduationSettings(token),
        listEligibleForGraduation(token),
        listStudents(token, { account_status: 'graduated', limit: 200 }),
      ]);
      setProgramLengthInput(String(settings.program_length_years));
      setEcYear(elig.ec_year);
      setEligible(elig.items);
      setGraduated(gradList.items || []);
      setSelectedIds(prev => prev.filter(id => elig.items.some(i => i.student_id === id)));
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load graduation data');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleSelected = (studentId: string) => {
    setSelectedIds(prev =>
      prev.includes(studentId) ? prev.filter(id => id !== studentId) : [...prev, studentId]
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
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}
      contentContainerStyle={{ padding: 20, gap: spacing[4], paddingBottom: 72 }}
    >
      <Typography variant="headingLg">Graduation</Typography>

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

      {loading ? (
        <ActivityIndicator />
      ) : (
        <>
          <Card padded style={{ gap: 10 }}>
            <Typography variant="headingSm">Eligible Students ({eligible.length})</Typography>
            {eligible.length === 0 ? (
              <Typography variant="bodySmMuted">No active students are currently eligible for graduation.</Typography>
            ) : (
              <>
                {eligible.map(cand => {
                  const checked = selectedIds.includes(cand.student_id);
                  return (
                    <Pressable
                      key={cand.student_id}
                      onPress={() => toggleSelected(cand.student_id)}
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingVertical: 8,
                        borderTopWidth: 1,
                        borderTopColor: colors.borderSubtle,
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Typography variant="body">{cand.full_name || cand.student_id}</Typography>
                        <Typography variant="bodySmMuted">
                          {formatMemberIdentity(cand.member_id, cand.batch_year, cand.year_of_study) || 'No batch'}
                        </Typography>
                      </View>
                      <Typography variant="bodySm" style={{ color: checked ? colors.primary : colors.textMuted }}>
                        {checked ? 'Selected' : 'Select'}
                      </Typography>
                    </Pressable>
                  );
                })}
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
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
              <Typography variant="bodySmMuted">No graduated students yet.</Typography>
            ) : (
              graduated.map(s => (
                <View
                  key={s.id}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 8,
                    borderTopWidth: 1,
                    borderTopColor: colors.borderSubtle,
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
  );
}
