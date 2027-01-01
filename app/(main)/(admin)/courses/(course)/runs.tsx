import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRunRegistrationRequests } from '@/hooks/useRunRegistrationRequests';
import type { CourseRun, DispatchMode, RegistrationQr } from '@/schemas/course-runs';
import type { Semester } from '@/schemas/semesters';
import { courseRunKeys } from '@/services/cache/keys-course-runs';
import {
  createCourseRun,
  dispatchCourseRun,
  getRegistrationQr,
  listCourseRuns,
  updateCourseRun,
} from '@/services/course-runs';
import { listSemesters } from '@/services/semesters';
import { ethiopianYear } from '@/utils/ethiopian-calendar';

function runStatusTone(status: string): 'success' | 'neutral' | 'info' {
  if (status === 'active' || status === 'open') return 'success';
  if (status === 'completed') return 'neutral';
  return 'info';
}

export default function AdminCourseRunsScreen() {
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const { colors, spacing } = useThemeTokens();
  const queryClient = useQueryClient();
  const [runs, setRuns] = useState<CourseRun[]>([]);
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Create form
  const [ecYearInput, setEcYearInput] = useState(String(ethiopianYear()));
  const [batchInput, setBatchInput] = useState('');
  const [selectedSemId, setSelectedSemId] = useState<string | null>(null);
  const [spansFullYear, setSpansFullYear] = useState(false);

  // Per-run extension / dispatch
  const [extendInputs, setExtendInputs] = useState<Record<string, string>>({});
  const [studentIdsInputs, setStudentIdsInputs] = useState<Record<string, string>>({});
  const [registrationQr, setRegistrationQr] = useState<RegistrationQr | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const invitationQueries = useRunRegistrationRequests(runs, token);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const [runList, semList] = await Promise.all([
        listCourseRuns(token, courseId),
        listSemesters(token),
      ]);
      setRuns(runList);
      setSemesters(semList);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load course runs');
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async () => {
    if (!token || !courseId) return;
    setBusy(true);
    try {
      await createCourseRun(token, courseId, {
        ec_year: Number(ecYearInput.trim()) || undefined,
        batch_year: batchInput.trim() ? Number(batchInput.trim()) : null,
        semester_id: spansFullYear ? null : selectedSemId,
        spans_full_year: spansFullYear,
      });
      setBatchInput('');
      setSelectedSemId(null);
      setSpansFullYear(false);
      await load();
      Alert.alert('Created', 'Course run created.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create course run');
    } finally {
      setBusy(false);
    }
  };

  const handleExtend = async (runId: string) => {
    if (!token) return;
    const extended_until = (extendInputs[runId] || '').trim();
    if (!extended_until) {
      Alert.alert('Date required', 'Enter an extension date (YYYY-MM-DD).');
      return;
    }
    setBusy(true);
    try {
      await updateCourseRun(token, runId, { extended_until });
      await load();
      Alert.alert('Extended', `Run extended until ${extended_until}.`);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to extend run');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleQr = async (runId: string) => {
    if (!token) return;
    if (registrationQr?.run_id === runId) {
      setRegistrationQr(null);
      return;
    }
    setBusy(true);
    try {
      setRegistrationQr(await getRegistrationQr(token, runId));
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to load the registration QR');
    } finally {
      setBusy(false);
    }
  };

  const handleDispatch = async (runId: string, mode: DispatchMode) => {
    if (!token) return;
    const rawIds = (studentIdsInputs[runId] || '')
      .split(/[\s,]+/)
      .map(s => s.trim())
      .filter(Boolean);
    if (mode === 'request_students' && rawIds.length === 0) {
      Alert.alert('Students required', 'Enter one or more student IDs.');
      return;
    }
    setBusy(true);
    try {
      const res = await dispatchCourseRun(token, runId, {
        mode,
        student_ids: mode === 'request_students' ? rawIds : undefined,
        note: (noteInputs[runId] || '').trim() || undefined,
      });
      Alert.alert(
        'Done',
        mode === 'auto_register_batch'
          ? `Enrolled ${res.enrolled_count} student(s).`
          : `Sent ${res.invited_count} registration request(s).`,
      );
      await queryClient.invalidateQueries({ queryKey: courseRunKeys.registrationRequestsPrefix() });
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to dispatch registration');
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
          <Typography variant="headingSm">Create Course Run</Typography>
          <TextInput
            accessibilityLabel="E.C. year"
            placeholder="E.C. year (e.g. 2019)"
            placeholderTextColor={colors.textMuted}
            value={ecYearInput}
            onChangeText={setEcYearInput}
            keyboardType="number-pad"
            style={inputStyle}
          />
          <TextInput
            accessibilityLabel="Batch year"
            placeholder="Batch year (optional, blank = everyone)"
            placeholderTextColor={colors.textMuted}
            value={batchInput}
            onChangeText={setBatchInput}
            keyboardType="number-pad"
            style={inputStyle}
          />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Typography variant="bodySm">Spans full year (both semesters)</Typography>
            <Switch
              accessibilityLabel="Spans full year"
              value={spansFullYear}
              onValueChange={setSpansFullYear}
            />
          </View>
          {!spansFullYear && semesters.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {semesters.map(sem => {
                const active = selectedSemId === sem.id;
                return (
                  <Pressable
                    key={sem.id}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: active }}
                    onPress={() => setSelectedSemId(active ? null : sem.id)}
                    style={{
                      minHeight: 36,
                      justifyContent: 'center',
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      borderRadius: 18,
                      borderWidth: 1,
                      borderColor: active ? colors.primary : colors.borderSubtle,
                      backgroundColor: active ? colors.primary : colors.surface,
                    }}
                  >
                    <Typography
                      variant="bodySm"
                      style={{ color: active ? colors.primaryContrast : colors.charcoal }}
                    >
                      {sem.ec_year} · Sem {sem.semester_number}
                    </Typography>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <Button title="Create Run" onPress={() => void handleCreate()} disabled={busy} />
        </Card>

        {loading && !loaded ? (
          <ListSkeleton count={2} />
        ) : error && !loaded ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : runs.length === 0 ? (
          <EmptyState
            icon="layers-outline"
            title="No runs yet"
            description="No runs created for this course yet."
          />
        ) : (
          runs.map((run, runIndex) => {
            const invitations = invitationQueries[runIndex];
            const telegramCounts = invitations?.data?.telegram_counts;
            const invitationItems = invitations?.data?.items ?? [];
            return (
              <Card key={run.id} padded style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Typography variant="headingSm" style={{ flex: 1 }}>
                    {run.ec_year} E.C. · {run.batch_year != null ? `Batch ${run.batch_year}` : 'All Batches'}
                  </Typography>
                  <StatusBadge
                    label={run.status.charAt(0).toUpperCase() + run.status.slice(1)}
                    tone={runStatusTone(run.status)}
                  />
                </View>
                {run.starts_on || run.ends_on ? (
                  <Typography variant="bodySmMuted">
                    {run.starts_on || '?'} → {run.ends_on || '?'}
                    {run.extended_until ? ` (extended to ${run.extended_until})` : ''}
                  </Typography>
                ) : null}
                {run.status !== 'completed' ? (
                  <View style={{ gap: 8, marginTop: 4 }}>
                    <Button
                      title={registrationQr?.run_id === run.id ? 'Hide registration QR' : 'Show registration QR'}
                      variant="outline"
                      disabled={busy}
                      onPress={() => void handleToggleQr(run.id)}
                    />
                    {registrationQr?.run_id === run.id ? (
                      <Image
                        accessibilityLabel="Registration QR code"
                        source={{ uri: `data:image/png;base64,${registrationQr.qr_code}` }}
                        style={{ width: 240, height: 240, alignSelf: 'center' }}
                        resizeMode="contain"
                      />
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <TextInput
                        placeholder="Extend until (YYYY-MM-DD)"
                        placeholderTextColor={colors.textMuted}
                        value={extendInputs[run.id] || ''}
                        onChangeText={t => setExtendInputs(prev => ({ ...prev, [run.id]: t }))}
                        style={[inputStyle, { flex: 1 }]}
                      />
                      <Button
                        title="Extend"
                        variant="outline"
                        disabled={busy}
                        onPress={() => void handleExtend(run.id)}
                      />
                    </View>
                    <TextInput
                      placeholder="Optional note for invitations"
                      placeholderTextColor={colors.textMuted}
                      value={noteInputs[run.id] || ''}
                      onChangeText={t => setNoteInputs(prev => ({ ...prev, [run.id]: t }))}
                      style={inputStyle}
                    />
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <Button
                        title="Auto-register batch"
                        disabled={busy}
                        onPress={() => void handleDispatch(run.id, 'auto_register_batch')}
                      />
                      <Button
                        title="Request whole batch"
                        variant="outline"
                        disabled={busy}
                        onPress={() => void handleDispatch(run.id, 'request_batch')}
                      />
                    </View>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <TextInput
                        placeholder="Student IDs (comma/space)"
                        placeholderTextColor={colors.textMuted}
                        value={studentIdsInputs[run.id] || ''}
                        onChangeText={t => setStudentIdsInputs(prev => ({ ...prev, [run.id]: t }))}
                        style={[inputStyle, { flex: 1 }]}
                      />
                      <Button
                        title="Invite Selected"
                        variant="outline"
                        disabled={busy}
                        onPress={() => void handleDispatch(run.id, 'request_students')}
                      />
                    </View>
                  </View>
                ) : null}
                <Card padded style={{ gap: 6, backgroundColor: colors.surfaceAlt }}>
                  <Typography variant="bodySm" style={{ fontWeight: '600' }}>
                    Telegram invitation delivery
                  </Typography>
                  {invitations?.isPending ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Typography variant="bodySmMuted">Loading invitation statuses…</Typography>
                    </View>
                  ) : invitations?.isError ? (
                    <Typography variant="bodySm" style={{ color: colors.statusError }}>
                      Could not load invitation delivery statuses.
                    </Typography>
                  ) : (
                    <>
                      <Typography variant="bodySmMuted">
                        Queued {telegramCounts?.queued ?? 0} · Sent {telegramCounts?.sent ?? 0} · Failed{' '}
                        {telegramCounts?.failed ?? 0} · Skipped {telegramCounts?.skipped ?? 0}
                      </Typography>
                      {invitationItems.length ? (
                        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 180 }} nestedScrollEnabled>
                          {invitationItems.map(invitation => (
                            <View
                              key={invitation.id}
                              style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: colors.borderSubtle }}
                            >
                              <Typography variant="bodySm">
                                {invitation.student_name || invitation.member_id || invitation.student_id}
                              </Typography>
                              <Typography
                                variant="bodyXs"
                                style={{
                                  color: invitation.telegram_status === 'failed' ? colors.statusError : colors.textMuted,
                                }}
                              >
                                Request {invitation.status} · Telegram {invitation.telegram_status || 'not requested'}
                              </Typography>
                              {invitation.telegram_error ? (
                                <Typography variant="bodyXs" style={{ color: colors.statusError }}>
                                  {invitation.telegram_error}
                                </Typography>
                              ) : null}
                            </View>
                          ))}
                        </ScrollView>
                      ) : (
                        <Typography variant="bodySmMuted">No course invitations for this run yet.</Typography>
                      )}
                    </>
                  )}
                </Card>
              </Card>
            );
          })
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
