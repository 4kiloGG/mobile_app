import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  getCourseOfferings,
  createCourseOffering,
  updateCourseOffering,
} from '@/services/courses';
import type { CourseOfferingDetail } from '@/schemas/courses';
import OfferingSummaryCard from '@/app/(main)/hub/courses/components/OfferingSummaryCard';
import Button from '@/components/primitives/Button';
import OfferingForm, { OfferingFormValues } from '@/components/admin/OfferingForm';

export default function AdminCourseOverview() {
  const { colors } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { courseId } = useAdminCourse();

  const [offerings, setOfferings] = useState<CourseOfferingDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseOfferingDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const list = await getCourseOfferings(courseId, token);
      setOfferings(list || []);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load course offerings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [token, courseId]);

  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>Admin only</Text></View>;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Course Overview</Text>
      <Text style={{ color: colors.textMuted }}>Course ID: {courseId}</Text>

      <View style={{ flexDirection:'row', alignItems:'center', justifyContent:'space-between', marginTop: 8 }}>
        <Text style={{ color: colors.charcoal, fontWeight:'600' }}>Offerings</Text>
        <Button title="+ New Offering" onPress={() => { setEditing(null); setModalOpen(true); }} />
      </View>

      {loading ? (
        <ActivityIndicator />
      ) : (
        <View style={{ gap: 8 }}>
          {loadError ? <Text accessibilityRole="alert" style={{ color: colors.statusError }}>{loadError}</Text> : null}
          {offerings.length === 0 ? (
            <Text style={{ color: colors.textMuted }}>No offerings yet. Create one to start publishing weeks.</Text>
          ) : null}
          {offerings.map((o) => (
            <Pressable
              key={o.id}
              onPress={() => { setEditing(o); setModalOpen(true); }}
              style={{ borderRadius:12 }}
            >
              <OfferingSummaryCard offering={o} />
            </Pressable>
          ))}
        </View>
      )}

      <OfferingForm
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing ? {
          course_id: editing.course_id,
          label: editing.label ?? undefined,
          cohort: editing.cohort ?? undefined,
          meeting_day: editing.meeting_day as any,
          meeting_time: editing.meeting_time,
          timezone: editing.timezone,
          attendance_window_minutes: editing.attendance_window_minutes,
          release_offset_minutes: editing.release_offset_minutes,
        } : { course_id: courseId! }}
        onSubmit={async (vals: OfferingFormValues) => {
          if (!token) return;
          if (editing) {
            const { course_id: _omit, ...patch } = vals as any;
            await updateCourseOffering(token, editing.id, patch);
          } else {
            await createCourseOffering(token, vals as any);
          }
          await load();
        }}
      />

      <Text style={{ color: colors.textMuted, marginTop: 16 }}>
        Use the tabs to manage Curriculum, Resources, Attendance, Enrollments, and Settings.
      </Text>
    </ScrollView>
  );
}
