import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, View } from 'react-native';

import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getCourseOfferings } from '@/services/courses';
import type { CourseOfferingDetail } from '@/services/courses';
import { useCourseContext } from '@/contexts/CourseContext';
import Card from '@/components/primitives/Card';

export default function OfferingPickerScreen() {
  const { courseId: courseIdParam } = useLocalSearchParams<{ courseId?: string }>();
  const { colors } = useThemeTokens();
  const { token } = useAuth();
  const router = useRouter();
  const { setOffering, courseId: ctxCourseId } = useCourseContext();

  const courseId = courseIdParam ?? ctxCourseId ?? null;

  const [items, setItems] = useState<CourseOfferingDetail[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const list = await getCourseOfferings(courseId, token);
      setItems(list);
    } catch (e: any) {
      setError(e?.message ?? 'Failed to load offerings');
    } finally {
      setLoading(false);
    }
  }, [courseId, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const empty = useMemo(() => !items.length && !loading && !error, [items.length, loading, error]);

  const handleSelect = useCallback((offeringId: string) => {
    setOffering(offeringId);
    router.back();
  }, [router, setOffering]);

  if (!courseId) {
    return (
      <View style={{ flex: 1, padding: 16, gap: 12 }}>
        <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal }}>Select Schedule</Text>
        <Text style={{ color: colors.textMuted }}>Open this screen with a courseId.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 20, fontWeight: '600', color: colors.charcoal, marginBottom: 8 }}>Select Schedule</Text>

      {error ? (
        <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.textMuted }}>{error}</Text>
          <TouchableOpacity onPress={load} style={{ alignSelf: 'flex-start', marginTop: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.accent }}>
            <Text style={{ color: colors.bg, fontWeight: '600' }}>Retry</Text>
          </TouchableOpacity>
        </Card>
      ) : null}

      {empty ? (
        <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.textMuted }}>No schedules found for this course.</Text>
        </Card>
      ) : null}

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => handleSelect(item.id)}>
            <Card padded style={{ borderColor: colors.borderSubtle, borderWidth: 1, marginBottom: 10 }}>
              <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{item.label ?? 'Course Schedule'}</Text>
              <Text style={{ color: colors.textMuted, marginTop: 4 }}>
                {item.meeting_day} • {item.meeting_time} ({item.timezone})
              </Text>
              {item.cohort ? <Text style={{ color: colors.textMuted, marginTop: 4 }}>Cohort: {item.cohort}</Text> : null}
            </Card>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
