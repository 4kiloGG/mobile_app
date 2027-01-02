import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { z } from 'zod';

import Button from '@/components/primitives/Button';
import { TextField } from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseRun } from '@/schemas/course-runs';
import { meetingDayEnum } from '@/schemas/courses';
import { runLabel } from '@/utils/course-runs';

export interface OfferingFormValues {
  run_id?: string;
  label?: string | null;
  cohort?: string | null;
  meeting_day: z.infer<typeof meetingDayEnum>;
  meeting_time: string; // HH:MM
  timezone: string;
  attendance_window_minutes: number;
  release_offset_minutes: number;
}

interface OfferingFormProps {
  /** The offering being edited; leave out for a new one. */
  initial?: Omit<OfferingFormValues, 'run_id'>;
  /** Runs a new offering can join. An offering's run can't be changed later. */
  runs: CourseRun[];
  onClose: () => void;
  onSubmit: (values: OfferingFormValues) => Promise<void>;
}

/** Create or edit an offering. Mount it when it opens, so it always starts from `initial`. */
export default function OfferingForm({ initial, runs, onClose, onSubmit }: OfferingFormProps) {
  const { colors } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const [runId, setRunId] = useState(runs.length === 1 ? runs[0].id : undefined);
  const [label, setLabel] = useState(initial?.label ?? '');
  const [cohort, setCohort] = useState(initial?.cohort ?? '');
  const [day, setDay] = useState(initial?.meeting_day);
  const [time, setTime] = useState((initial?.meeting_time ?? '').slice(0, 5));
  const [timezone, setTimezone] = useState(initial?.timezone ?? 'Africa/Addis_Ababa');
  const [windowMinutes, setWindowMinutes] = useState(String(initial?.attendance_window_minutes ?? 30));
  const [releaseMinutes, setReleaseMinutes] = useState(String(initial?.release_offset_minutes ?? 0));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async () => {
    const attendanceWindow = Number(windowMinutes);
    const releaseOffset = Number(releaseMinutes);
    if (!initial && runs.length > 0 && !runId) return setError('Choose who this offering is for.');
    if (!day) return setError('Choose the meeting day.');
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return setError('Write the time as HH:MM, for example 14:00.');
    if (!Number.isInteger(attendanceWindow) || attendanceWindow < 0 || attendanceWindow > 180) {
      return setError('Check-in can stay open for 0 to 180 minutes.');
    }
    if (!Number.isInteger(releaseOffset) || releaseOffset < 0 || releaseOffset > 720) {
      return setError('Check-in can open 0 to 720 minutes before the class.');
    }

    setSaving(true);
    setError('');
    try {
      await onSubmit({
        ...(initial || !runId ? {} : { run_id: runId }),
        label: label.trim() || null,
        cohort: cohort.trim() || null,
        meeting_day: day,
        meeting_time: time,
        timezone: timezone.trim(),
        attendance_window_minutes: attendanceWindow,
        release_offset_minutes: releaseOffset,
      });
      onClose();
    } catch (e: any) {
      setError(e?.message || 'Could not save the offering.');
      setSaving(false);
    }
  };

  const chip = (key: string, text: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={text}
      onPress={onPress}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 14,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: selected ? colors.primary : colors.borderSubtle,
        backgroundColor: selected ? colors.primary : colors.surface,
      }}
    >
      <Typography variant="bodySm" style={{ color: selected ? colors.primaryContrast : colors.charcoal }}>{text}</Typography>
    </Pressable>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top }}
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>{initial ? 'Edit offering' : 'New offering'}</Typography>
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={12}>
            <Typography variant="body" style={{ color: colors.primary }}>Close</Typography>
          </Pressable>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 32 }}
        >
          {initial ? null : runs.length === 0 ? (
            <Typography variant="bodySm" style={{ color: colors.textMuted }}>
              This course has no run yet, so this offering will be open to every batch. To teach one batch only,
              create its run in the Runs tab first.
            </Typography>
          ) : (
            <View style={{ gap: 8 }}>
              <Typography variant="body" style={{ color: colors.charcoal }}>Who is it for?</Typography>
              <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {runs.map(run => chip(run.id, runLabel(run), run.id === runId, () => setRunId(run.id)))}
              </View>
            </View>
          )}

          <TextField variant="floating" label="Name (for example Evening Group)" value={label} onChangeText={setLabel} />
          <TextField variant="floating" label="Group (optional)" value={cohort} onChangeText={setCohort} />

          <Typography variant="body" style={{ color: colors.charcoal }}>Meeting day</Typography>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {meetingDayEnum.options.map(option =>
              chip(option, option[0].toUpperCase() + option.slice(1, 3), option === day, () => setDay(option)),
            )}
          </View>

          <TextField variant="floating" label="Time, 24-hour clock (HH:MM)" value={time} onChangeText={setTime} />
          <Typography variant="bodySm" style={{ color: colors.textMuted }}>
            8:00 in the afternoon on the Ethiopian clock is 14:00 here.
          </Typography>
          <TextField variant="floating" label="Timezone" value={timezone} onChangeText={setTimezone} autoCapitalize="none" />
          <TextField
            variant="floating"
            label="Check-in opens, minutes before class"
            value={releaseMinutes}
            onChangeText={setReleaseMinutes}
            keyboardType="numeric"
          />
          <TextField
            variant="floating"
            label="Check-in stays open, minutes after the start"
            value={windowMinutes}
            onChangeText={setWindowMinutes}
            keyboardType="numeric"
          />

          {error ? (
            <Typography accessibilityRole="alert" variant="bodySm" style={{ color: colors.statusError }}>{error}</Typography>
          ) : null}
          <Button title={initial ? 'Save' : 'Create offering'} onPress={save} loading={saving} disabled={saving} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
