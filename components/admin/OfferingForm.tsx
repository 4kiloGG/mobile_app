import React, { useEffect, useMemo, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, ScrollView } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Button from '@/components/primitives/Button';
import { meetingDayEnum } from '@/schemas/courses';
import { z } from 'zod';

export interface OfferingFormValues {
  course_id: string;
  label?: string | null;
  cohort?: string | null;
  meeting_day: z.infer<typeof meetingDayEnum>;
  meeting_time: string; // HH:MM
  timezone: string;
  attendance_window_minutes?: number;
  release_offset_minutes?: number;
}

function initialOfferingValues(initial?: Partial<OfferingFormValues> & { course_id: string }): OfferingFormValues {
  return {
    course_id: initial?.course_id || '',
    label: initial?.label || '',
    cohort: initial?.cohort || '',
    meeting_day: (initial?.meeting_day as any) || 'monday',
    meeting_time: initial?.meeting_time || '09:00',
    timezone: initial?.timezone || 'Africa/Addis_Ababa',
    attendance_window_minutes: initial?.attendance_window_minutes ?? 30,
    release_offset_minutes: initial?.release_offset_minutes ?? 0,
  };
}

export default function OfferingForm({
  visible,
  onClose,
  initial,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  initial?: Partial<OfferingFormValues> & { course_id: string };
  onSubmit: (values: OfferingFormValues) => Promise<void> | void;
}) {
  const { colors } = useThemeTokens();
  const [values, setValues] = useState<OfferingFormValues>(() => initialOfferingValues(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const days = useMemo(() => (meetingDayEnum.options as unknown as string[]), []);

  useEffect(() => {
    if (visible) {
      setValues(initialOfferingValues(initial));
      setError(null);
    }
  }, [visible, initial?.course_id, initial?.label, initial?.cohort, initial?.meeting_day, initial?.meeting_time, initial?.timezone, initial?.attendance_window_minutes, initial?.release_offset_minutes]);

  function patch<K extends keyof OfferingFormValues>(k: K, v: OfferingFormValues[K]) {
    setValues((prev) => ({ ...prev, [k]: v }));
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
        <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'700', fontSize:18 }}>{initial ? 'Edit Offering' : 'New Offering'}</Text>
          <Pressable onPress={onClose}><Text style={{ color: colors.primary }}>Close</Text></Pressable>
        </View>

        <ScrollView contentContainerStyle={{ gap:12, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Offering label (optional)</Text>
          <TextInput placeholder="Label (optional)" value={values.label ?? ''} onChangeText={(t)=>patch('label', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Cohort (optional)</Text>
          <TextInput placeholder="Cohort (optional)" value={values.cohort ?? ''} onChangeText={(t)=>patch('cohort', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Meeting day</Text>
          <View style={{ flexDirection:'row', flexWrap: 'wrap', gap:8 }}>
            {days.map((d) => (
              <Pressable key={d} onPress={()=>patch('meeting_day', d as any)} style={{ paddingHorizontal:12, paddingVertical:6, borderRadius:16, borderWidth:1, borderColor: values.meeting_day===d? colors.primary: colors.borderSubtle, backgroundColor: values.meeting_day===d? colors.primary: colors.surface }}>
                <Text style={{ color: values.meeting_day===d? colors.bg: colors.textSubtle, fontWeight:'700' }}>{d.charAt(0).toUpperCase() + d.slice(1)}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Meeting time (24-hour, local to the timezone)</Text>
          <TextInput placeholder="HH:MM, e.g. 09:00" value={values.meeting_time} onChangeText={(t)=>patch('meeting_time', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Timezone (IANA name)</Text>
          <TextInput placeholder="e.g. Africa/Addis_Ababa" value={values.timezone} onChangeText={(t)=>patch('timezone', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Attendance window after meeting (minutes)</Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>How many minutes after the scheduled start attendance stays open (0–180).</Text>
          <TextInput placeholder="30 minutes" keyboardType="numeric" value={String(values.attendance_window_minutes ?? 30)} onChangeText={(t)=>patch('attendance_window_minutes', Number(t||0))} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>Release offset before meeting (minutes)</Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>How many minutes before the scheduled start attendance opens (0–720).</Text>
          <TextInput placeholder="0 minutes" keyboardType="numeric" value={String(values.release_offset_minutes ?? 0)} onChangeText={(t)=>patch('release_offset_minutes', Number(t||0))} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          {error ? <Text accessibilityRole="alert" style={{ color: colors.statusError }}>{error}</Text> : null}
          <Button title={saving ? 'Saving…' : (initial ? 'Save' : 'Create Offering')} disabled={saving} onPress={async () => {
            setSaving(true);
            setError(null);
            try {
              await onSubmit(values);
              onClose();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Could not save offering. Please try again.');
            } finally {
              setSaving(false);
            }
          }} />
        </ScrollView>
      </View>
    </Modal>
  );
}
