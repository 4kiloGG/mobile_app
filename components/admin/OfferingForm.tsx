import React, { useMemo, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable } from 'react-native';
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
  const [values, setValues] = useState<OfferingFormValues>(() => ({
    course_id: initial?.course_id || '',
    label: initial?.label || '',
    cohort: initial?.cohort || '',
    meeting_day: (initial?.meeting_day as any) || 'monday',
    meeting_time: initial?.meeting_time || '09:00',
    timezone: initial?.timezone || 'Africa/Addis_Ababa',
    attendance_window_minutes: initial?.attendance_window_minutes ?? 30,
    release_offset_minutes: initial?.release_offset_minutes ?? 0,
  }));
  const [saving, setSaving] = useState(false);

  const days = useMemo(() => (meetingDayEnum.options as unknown as string[]), []);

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

        <View style={{ gap:12 }}>
          <TextInput placeholder="Label (optional)" value={values.label ?? ''} onChangeText={(t)=>patch('label', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <TextInput placeholder="Cohort (optional)" value={values.cohort ?? ''} onChangeText={(t)=>patch('cohort', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          <View style={{ flexDirection:'row', gap:8 }}>
            {days.map((d) => (
              <Pressable key={d} onPress={()=>patch('meeting_day', d as any)} style={{ paddingHorizontal:12, paddingVertical:6, borderRadius:16, borderWidth:1, borderColor: values.meeting_day===d? colors.primary: colors.borderSubtle, backgroundColor: values.meeting_day===d? colors.primary: colors.surface }}>
                <Text style={{ color: values.meeting_day===d? colors.bg: colors.textSubtle, fontWeight:'700' }}>{d.slice(0,3)}</Text>
              </Pressable>
            ))}
          </View>

          <TextInput placeholder="Meeting Time (HH:MM)" value={values.meeting_time} onChangeText={(t)=>patch('meeting_time', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <TextInput placeholder="Timezone" value={values.timezone} onChangeText={(t)=>patch('timezone', t)} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          <TextInput placeholder="Attendance window (min)" keyboardType="numeric" value={String(values.attendance_window_minutes ?? 30)} onChangeText={(t)=>patch('attendance_window_minutes', Number(t||0))} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />
          <TextInput placeholder="Release offset (min)" keyboardType="numeric" value={String(values.release_offset_minutes ?? 0)} onChangeText={(t)=>patch('release_offset_minutes', Number(t||0))} placeholderTextColor={colors.textMuted} style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, padding:12, borderRadius:8, color: colors.charcoal }} />

          <Button title={saving ? 'Saving…' : (initial ? 'Save' : 'Create Offering')} onPress={async () => { setSaving(true); try { await onSubmit(values); onClose(); } finally { setSaving(false); } }} />
        </View>
      </View>
    </Modal>
  );
}
