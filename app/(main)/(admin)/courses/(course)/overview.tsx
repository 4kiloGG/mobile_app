import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import OfferingSummaryCard from '@/app/(main)/hub/courses/components/OfferingSummaryCard';
import OfferingForm, { OfferingFormValues } from '@/components/admin/OfferingForm';
import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseOfferingDetail } from '@/schemas/courses';
import {
  createCourseOffering,
  getCourseOfferings,
  updateCourseOffering,
} from '@/services/courses';

export default function AdminCourseOverview() {
  const { colors, spacing } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { courseId } = useAdminCourse();

  const [offerings, setOfferings] = useState<CourseOfferingDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseOfferingDetail | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await getCourseOfferings(courseId, token);
      setOfferings(list || []);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load offerings.');
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!isAdmin) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad, backgroundColor: colors.bg }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Admin only"
          description="Only administrators can manage course offerings."
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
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
      <Typography variant="headingSm" style={{ color: colors.charcoal }}>
        Course Overview
      </Typography>
      <Typography variant="bodySmMuted">Course ID: {courseId}</Typography>

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
        <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
          Offerings
        </Typography>
        <Button
          title="+ New Offering"
          size="sm"
          onPress={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        />
      </View>

      {loading && !loaded ? (
        <ListSkeleton count={2} />
      ) : error && !loaded ? (
        <LoadError message={error} onRetry={() => void load()} />
      ) : offerings.length === 0 ? (
        <EmptyState
          icon="calendar-outline"
          title="No offerings yet"
          description="Create an offering to start publishing weekly modules."
        />
      ) : (
        <View style={{ gap: 10 }}>
          {offerings.map((o) => {
            const name = o.label || o.cohort || o.id.slice(0, 6);
            return (
              <Card
                key={o.id}
                padded={false}
                style={{ overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Edit offering ${name}`}
                  android_ripple={{ color: colors.surfacePressed }}
                  onPress={() => {
                    setEditing(o);
                    setModalOpen(true);
                  }}
                  style={({ pressed }) => ({
                    padding: 12,
                    backgroundColor: pressed ? colors.surfaceHover : 'transparent',
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_700Bold', flex: 1 }}>
                      {name}
                    </Typography>
                    <Typography variant="bodySmMuted">
                      {o.meeting_day.slice(0, 3).toUpperCase()} • {o.meeting_time} ({o.timezone})
                    </Typography>
                  </View>
                  <View style={{ marginTop: 8 }}>
                    <OfferingSummaryCard offering={{ id: o.id } as any} />
                  </View>
                </Pressable>
              </Card>
            );
          })}
        </View>
      )}

      <OfferingForm
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={
          editing
            ? {
                course_id: editing.course_id,
                label: editing.label ?? undefined,
                cohort: editing.cohort ?? undefined,
                meeting_day: editing.meeting_day as any,
                meeting_time: editing.meeting_time,
                timezone: editing.timezone,
                attendance_window_minutes: editing.attendance_window_minutes,
                release_offset_minutes: editing.release_offset_minutes,
              }
            : { course_id: courseId! }
        }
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

      <Typography variant="bodySmMuted" style={{ marginTop: 8 }}>
        Use the tabs to manage Curriculum, Resources, Attendance, Enrollments, and Settings.
      </Typography>
    </ScrollView>
  );
}
