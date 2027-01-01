import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import {
  autoCompleteExpiredRuns,
  listSemesters,
  upsertSemester,
} from '@/services/semesters';
import { ethiopianYear } from '@/utils/ethiopian-calendar';

export default function AdminSemestersScreen() {
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [ecYearInput, setEcYearInput] = useState(String(ethiopianYear()));
  const [s1Start, setS1Start] = useState('');
  const [s1End, setS1End] = useState('');
  const [s2Start, setS2Start] = useState('');
  const [s2End, setS2End] = useState('');
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const parsedYear = Number(ecYearInput.trim());
  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !Number.isInteger(parsedYear) || parsedYear < 1990) return;
    setLoading(true);
    setError(null);
    try {
      const items = await listSemesters(token, parsedYear);
      const sem1 = items.find(i => i.semester_number === 1);
      const sem2 = items.find(i => i.semester_number === 2);
      setS1Start(sem1?.starts_on || '');
      setS1End(sem1?.ends_on || '');
      setS2Start(sem2?.starts_on || '');
      setS2End(sem2?.ends_on || '');
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load semesters');
    } finally {
      setLoading(false);
    }
  }, [token, parsedYear]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async (semesterNumber: 1 | 2) => {
    if (!token || !Number.isInteger(parsedYear)) return;
    const starts_on = (semesterNumber === 1 ? s1Start : s2Start).trim();
    const ends_on = (semesterNumber === 1 ? s1End : s2End).trim();
    if (!starts_on || !ends_on) {
      Alert.alert('Dates required', 'Enter both start and end dates (YYYY-MM-DD).');
      return;
    }
    setBusy(true);
    try {
      await upsertSemester(token, parsedYear, semesterNumber, {
        starts_on,
        ends_on,
        name: `Semester ${semesterNumber}`,
      });
      await load();
      Alert.alert('Saved', `Semester ${semesterNumber} dates updated.`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save semester');
    } finally {
      setBusy(false);
    }
  };

  const handleAutoComplete = async () => {
    if (!token) return;
    setBusy(true);
    try {
      const res = await autoCompleteExpiredRuns(token);
      Alert.alert('Done', `Auto-completed ${res.completed_count} expired course run(s).`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to auto-complete runs');
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = {
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    backgroundColor: colors.surfaceAlt,
    color: colors.charcoal,
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Semesters"
        subtitle="Configure Ethiopian calendar semester dates"
        icon="calendar-outline"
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
        <Card padded style={{ gap: 8 }}>
          <Typography variant="headingSm">Ethiopian Year (E.C.)</Typography>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <TextInput
              value={ecYearInput}
              onChangeText={setEcYearInput}
              keyboardType="number-pad"
              accessibilityLabel="Ethiopian year"
              style={[inputStyle, { flex: 1 }]}
            />
            <Button title="Load" onPress={() => void load()} disabled={busy} />
          </View>
        </Card>

        {loading && !loaded ? (
          <ListSkeleton count={2} />
        ) : error && !loaded ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : (
          <>
            <Card padded style={{ gap: 10 }}>
              <Typography variant="headingSm">Semester 1</Typography>
              <Typography variant="bodySmMuted">Starts</Typography>
              <TextInput
                accessibilityLabel="Start date"
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={s1Start}
                onChangeText={setS1Start}
                style={inputStyle}
              />
              <Typography variant="bodySmMuted">Ends</Typography>
              <TextInput
                accessibilityLabel="End date"
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={s1End}
                onChangeText={setS1End}
                style={inputStyle}
              />
              <Button title="Save Semester 1" onPress={() => void handleSave(1)} disabled={busy} />
            </Card>

            <Card padded style={{ gap: 10 }}>
              <Typography variant="headingSm">Semester 2</Typography>
              <Typography variant="bodySmMuted">Starts</Typography>
              <TextInput
                accessibilityLabel="Start date"
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={s2Start}
                onChangeText={setS2Start}
                style={inputStyle}
              />
              <Typography variant="bodySmMuted">Ends</Typography>
              <TextInput
                accessibilityLabel="End date"
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={s2End}
                onChangeText={setS2End}
                style={inputStyle}
              />
              <Button title="Save Semester 2" onPress={() => void handleSave(2)} disabled={busy} />
            </Card>
          </>
        )}

        <Card padded style={{ gap: 8 }}>
          <Typography variant="headingSm">Course Run Completion</Typography>
          <Typography variant="bodySmMuted">
            Automatically mark any course runs past their end date (or extended date) as completed.
          </Typography>
          <Button
            title="Auto-Complete Expired Runs"
            variant="outline"
            disabled={busy}
            onPress={() => void handleAutoComplete()}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
