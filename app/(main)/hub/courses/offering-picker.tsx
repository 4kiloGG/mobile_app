import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getCourseOfferings } from '@/services/courses';
import type { CourseOfferingDetail } from '@/services/courses';
import { formatMeeting } from '@/utils/class-times';

export default function OfferingPickerScreen() {
  const { courseId: courseIdParam } = useLocalSearchParams<{ courseId?: string }>();
  const { colors, spacing } = useThemeTokens();
  const { token } = useAuth();
  const router = useRouter();
  const { setOffering, courseId: ctxCourseId } = useCourseContext();

  const courseId = courseIdParam ?? ctxCourseId ?? null;
  const horizontalPad = spacing?.[4] ?? 16;

  const [items, setItems] = useState<CourseOfferingDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await getCourseOfferings(courseId, token, { mine: true });
      setItems(list);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load offerings');
    } finally {
      setLoading(false);
    }
  }, [courseId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSelect = useCallback(
    (offeringId: string) => {
      setOffering(offeringId);
      router.back();
    },
    [router, setOffering],
  );

  const header = (
    <ProfessionalHeader
      title="Select Schedule"
      subtitle="Choose your weekly class cohort"
      icon="calendar-outline"
      onBack={() => router.back()}
    />
  );

  if (!courseId) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="calendar-outline"
            title="Course required"
            description="Open this screen with a courseId."
          />
        </View>
      </View>
    );
  }

  if (loading && !loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: horizontalPad, gap: 10, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          error ? <LoadError message={error} onRetry={() => void load()} /> : null
        }
        ListEmptyComponent={
          error ? null : (
            <EmptyState
              icon="calendar-outline"
              title="No schedules found"
              description="No schedules found for this course."
            />
          )
        }
        renderItem={({ item }) => {
          const title = item.label ?? 'Course Schedule';
          return (
            <Card
              padded={false}
              style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}
            >
              <Pressable
                cssInterop={false}
                accessibilityRole="button"
                accessibilityLabel={title}
                android_ripple={{ color: colors.surfacePressed }}
                onPress={() => handleSelect(item.id)}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  minHeight: 68,
                  paddingHorizontal: 14,
                  paddingVertical: 12,
                  gap: 12,
                  backgroundColor: pressed ? colors.surfaceHover : 'transparent',
                })}
              >
                <View style={{ flex: 1, gap: 2 }}>
                  <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                    {title}
                  </Typography>
                  <Typography variant="bodySmMuted">
                    {formatMeeting(item)}
                  </Typography>
                  {item.cohort ? (
                    <Typography variant="bodySmMuted">Cohort: {item.cohort}</Typography>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
              </Pressable>
            </Card>
          );
        }}
      />
    </View>
  );
}
