import { useCallback } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity } from 'react-native';
import { useMyCourses } from '@/hooks/useMyCourses';
import { useCourseContext } from '@/contexts/CourseContext';
import type { MyCourseSummary } from '@/services/courses';
import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

export default function MyCoursesScreen() {
  const {
    items,
    loading,
    refreshing,
    error,
    refresh,
  } = useMyCourses();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { setCourse } = useCourseContext();

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const errorMessage = error?.message ?? null;

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (errorMessage) {
    return (
      <View style={{ flex:1, padding:16, gap:12, justifyContent:'center', backgroundColor: colors.bg }}>
        <Text style={{ color: colors.textMuted }}>{errorMessage}</Text>
        <TouchableOpacity
          disabled={refreshing}
          onPress={handleRefresh}
          style={{ alignSelf:'flex-start', paddingHorizontal:12, paddingVertical:8, borderRadius:8, backgroundColor: colors.accent, opacity: refreshing ? 0.6 : 1 }}
        >
          <Text style={{ color: colors.bg, fontWeight:'600' }}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>My Courses</Text>
      <FlatList<MyCourseSummary>
        refreshing={refreshing}
        onRefresh={handleRefresh}
        data={items}
        keyExtractor={(i) => i.course_id}
        ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No courses yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            onPress={() => {
              setCourse(item.course_id);
              router.push({
                pathname: '/(main)/hub/courses',
                params: { courseId: item.course_id, title: item.title },
              });
            }}
          >
            <Card padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth:1 }}>
              <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom:4 }}>{item.code} – {item.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize:12 }}>{item.status === 'archived' ? 'Completed / Archived' : 'Active'}</Text>
            </Card>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}
