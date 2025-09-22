import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList, TouchableOpacity } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseRecordings, CourseRecording } from '@/services/courses';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import { ForumPostComposer } from '@/components/forms/forum/ForumPostComposer';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [items, setItems] = useState<CourseRecording[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!token || !id) { setLoading(false); return; }
      try {
        const res: any = await getCourseRecordings(token, id);
        if (!mounted) return;
        setItems(res.items || []);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load recordings');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token, id]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>{error}</Text></View>;

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>Course Recordings</Text>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No recordings yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => router.push({ pathname: '/(main)/hub/courses/recording', params: { id: item.id, courseId: id } })}>
            <Card padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth:1 }}>
              <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom:4 }}>{item.title}</Text>
              <Text style={{ color: colors.textMuted, fontSize:12 }}>{item.session_date || 'No date'} • {item.duration_sec ? Math.round(item.duration_sec / 60) + ' min' : 'Length unknown'}</Text>
            </Card>
          </TouchableOpacity>
        )}
      />
      {/* Forum Composer removed as requested */}
    </View>
  );
}
