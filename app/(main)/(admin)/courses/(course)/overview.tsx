import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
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
import type { CourseRun } from '@/schemas/course-runs';
import type { CourseOfferingDetail } from '@/schemas/courses';
import { listCourseRuns } from '@/services/course-runs';
import {
  createCourseOffering,
  getCourseOfferings,
  updateCourseOffering,
} from '@/services/courses';
import { runLabel } from '@/utils/course-runs';
import { canManageCourses } from '@/utils/staff-access';

export default function AdminCourseOverview() {
  const { colors, spacing } = useThemeTokens();
  const { token, user } = useAuth();
  const { courseId } = useAdminCourse();

  const [offerings, setOfferings] = useState<CourseOfferingDetail[]>([]);
  const [runs, setRuns] = useState<CourseRun[]>([]);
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
      const [offeringList, runList] = await Promise.all([
        getCourseOfferings(courseId, token),
        listCourseRuns(token, courseId),
      ]);
      setOfferings(offeringList || []);
      setRuns(runList || []);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load offerings.');
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  // The tabs stay open side by side, so each one reloads when opened: another tab may have changed this.
  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  if (!canManageCourses(user?.role)) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', padding: horizontalPad, backgroundColor: colors.bg }}>
        <EmptyState
          icon="lock-closed-outline"
          title="Restricted"
          description="Only admins and course managers can manage offerings."
        />
      </View>
    );
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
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
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
        <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
          Offerings
        </Typography>
        <Button
          title="+ New Offering"
          size="sm"
          disabled={!loaded}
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
            const run = runs.find(r => r.id === o.run_id);
            return (
              <Card
                key={o.id}
                padded={false}
                style={{ overflow: 'hidden', borderWidth: 1, borderColor: colors.borderSubtle }}
              >
                <Pressable
                  cssInterop={false}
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
                  </View>
                  {run ? (
                    <Typography variant="bodySm" style={{ color: colors.textMuted }}>{runLabel(run)}</Typography>
                  ) : null}
                  <View style={{ marginTop: 8 }}>
                    <OfferingSummaryCard offering={o} />
                  </View>
                </Pressable>
              </Card>
            );
          })}
        </View>
      )}

      {modalOpen ? (
        <OfferingForm
          initial={editing ?? undefined}
          runs={runs.filter(run => run.status !== 'completed')}
          onClose={() => setModalOpen(false)}
          onSubmit={async (values: OfferingFormValues) => {
            if (!token || !courseId) throw new Error('Your session expired. Sign in again.');
            if (editing) {
              await updateCourseOffering(token, editing.id, values);
            } else {
              await createCourseOffering(token, { ...values, course_id: courseId });
            }
            await load();
          }}
        />
      ) : null}

    </ScrollView>
  );
}
