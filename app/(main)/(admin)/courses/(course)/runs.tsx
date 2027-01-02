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
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import { DateTimeField } from '@/components/forms/DateTimeField';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { TextField } from '@/components/primitives/TextField';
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
import { runLabel } from '@/utils/course-runs';

function runStatusTone(status: string): 'success' | 'neutral' | 'info' {
  if (status === 'active' || status === 'open') return 'success';
  if (status === 'completed') return 'neutral';
  return 'info';
}

const TELEGRAM_REASONS: Record<string, string> = {
  telegram_not_configured: 'Telegram messages are not set up on the server. The student still sees the invitation in the app.',
  telegram_chat_not_linked: 'This student has not linked Telegram. They still see the invitation in the app.',
};

function telegramReason(code: string): string {
  return TELEGRAM_REASONS[code] ?? `Telegram could not deliver it (${code}).`;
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
      Alert.alert('Date required', 'Choose the new last day first.');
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

  const handleStatus = async (runId: string, status: 'open' | 'closed' | 'completed') => {
    if (!token) return;
    setBusy(true);
    try {
      await updateCourseRun(token, runId, { status });
      if (status === 'completed') setRegistrationQr(null);
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not change the run');
    } finally {
      setBusy(false);
    }
  };

  const confirmComplete = (run: CourseRun) =>
    Alert.alert('Complete this run?', `${runLabel(run)} will be finished for good. It can't be opened again.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Complete', style: 'destructive', onPress: () => void handleStatus(run.id, 'completed') },
    ]);

  const confirmAutoRegister = (run: CourseRun) =>
    Alert.alert(
      run.batch_year != null ? `Register all of Batch ${run.batch_year}?` : 'Register every active student?',
      'They are registered right away, without being asked.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Register', onPress: () => void handleDispatch(run.id, 'auto_register_batch') },
      ],
    );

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
      Alert.alert('Students required', 'Enter one or more member IDs.');
      return;
    }
    const wrongIds = rawIds.filter(id => !/^GG-\d{4}-\d+$/i.test(id));
    if (mode === 'request_students' && wrongIds.length > 0) {
      Alert.alert('Check the member IDs', `These are not member IDs: ${wrongIds.join(', ')}. They look like GG-2018-0013.`);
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
          : `Sent ${res.invited_count} registration request(s).${
              res.skipped_count ? ` Skipped ${res.skipped_count}: another batch, or not an active account.` : ''
            }`,
      );
      await queryClient.invalidateQueries({ queryKey: courseRunKeys.registrationRequestsPrefix() });
      await load();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to dispatch registration');
    } finally {
      setBusy(false);
    }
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
          <TextField
            variant="floating"
            label="Year it is taught (E.C.)"
            value={ecYearInput}
            onChangeText={setEcYearInput}
            keyboardType="number-pad"
          />
          <TextField
            variant="floating"
            label="Batch (empty = every batch)"
            value={batchInput}
            onChangeText={setBatchInput}
            keyboardType="number-pad"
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
                    {runLabel(run)}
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
                    {run.status === 'open' ? <Button
                      title={registrationQr?.run_id === run.id ? 'Hide registration QR' : 'Show registration QR'}
                      variant="outline"
                      disabled={busy}
                      onPress={() => void handleToggleQr(run.id)}
                    /> : null}
                    {run.status === 'open' && registrationQr?.run_id === run.id ? (
                      <Image
                        accessibilityLabel="Registration QR code"
                        source={{ uri: `data:image/png;base64,${registrationQr.qr_code}` }}
                        style={{ width: 240, height: 240, alignSelf: 'center' }}
                        resizeMode="contain"
                      />
                    ) : null}
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                      <Button
                        title={run.status === 'open' ? 'Close registration' : 'Reopen registration'}
                        variant="outline"
                        disabled={busy}
                        onPress={() => void handleStatus(run.id, run.status === 'open' ? 'closed' : 'open')}
                      />
                      <Button title="Complete run" variant="outline" disabled={busy} onPress={() => confirmComplete(run)} />
                    </View>

                    <DateTimeField
                      mode="date"
                      label="Extend until"
                      value={extendInputs[run.id] || ''}
                      minimumDate={run.ends_on ? new Date(`${run.ends_on}T00:00`) : undefined}
                      onChange={iso => setExtendInputs(prev => ({ ...prev, [run.id]: iso.slice(0, 10) }))}
                    />
                    <Button
                      title="Extend"
                      variant="outline"
                      disabled={busy || !extendInputs[run.id]}
                      onPress={() => void handleExtend(run.id)}
                    />

                    {run.status === 'open' ? (
                      <>
                        <Typography variant="body" style={{ marginTop: 8 }}>Add students</Typography>
                        <Button title="Register the whole batch now" disabled={busy} onPress={() => confirmAutoRegister(run)} />
                        <Typography variant="bodySmMuted">Or invite them, so each student can accept or decline:</Typography>
                        <TextField
                          variant="floating"
                          label="Note in the invitation (optional)"
                          value={noteInputs[run.id] || ''}
                          onChangeText={t => setNoteInputs(prev => ({ ...prev, [run.id]: t }))}
                        />
                        <Button
                          title="Invite the whole batch"
                          variant="outline"
                          disabled={busy}
                          onPress={() => void handleDispatch(run.id, 'request_batch')}
                        />
                        <TextField
                          variant="floating"
                          label="Member IDs (GG-2018-0013, ...)"
                          value={studentIdsInputs[run.id] || ''}
                          onChangeText={t => setStudentIdsInputs(prev => ({ ...prev, [run.id]: t }))}
                          autoCapitalize="characters"
                          autoCorrect={false}
                        />
                        <Button
                          title="Invite these students"
                          variant="outline"
                          disabled={busy}
                          onPress={() => void handleDispatch(run.id, 'request_students')}
                        />
                      </>
                    ) : (
                      <Typography variant="bodySmMuted">Registration is closed. Reopen it to add students.</Typography>
                    )}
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
                                <Typography variant="bodyXs" style={{ color: invitation.telegram_status === 'failed' ? colors.statusError : colors.textMuted }}>
                                  {telegramReason(invitation.telegram_error)}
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
