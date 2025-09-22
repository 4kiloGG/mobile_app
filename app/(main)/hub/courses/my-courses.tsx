import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { getMyCourses, MyCourseSummary } from '@/services/courses';
import Card from '@/components/primitives/Card';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRouter } from 'expo-router';

export default function MyCoursesScreen() {
  const { token } = useAuth();
  const [items, setItems] = useState<MyCourseSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { colors } = useThemeTokens();
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!token) { setLoading(false); return; }
      try {
        const res: any = await getMyCourses(token);
        if (!mounted) return;
        setItems(res.items || []);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load courses');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>{error}</Text></View>;

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>My Courses</Text>
      <FlatList
        data={items}
        keyExtractor={(i) => i.course_id}
        ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No courses yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => router.push({ pathname: '/(main)/hub/courses/course', params: { id: item.course_id } })}>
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
