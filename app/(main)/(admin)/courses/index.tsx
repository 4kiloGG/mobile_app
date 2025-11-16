import { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import TextField from '@/components/primitives/TextField';
import Button from '@/components/primitives/Button';
import { apiGet } from '@/services/api/client';
import { useRouter } from 'expo-router';

interface Course { id: string; code: string; title: string; description?: string | null; status: string; cover_image_url?: string | null; created_at: string }

export default function AdminCoursesListScreen() {
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [items, setItems] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    if (!token) return;
    try {
      setError(null);
      const res: any = await apiGet('/courses/', token);
      setItems(res.items || []);
    } catch (e: any) { setError(e?.message || 'Failed to load'); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, [token]);

  function filtered() {
    if (!search.trim()) return items;
    const q = search.toLowerCase();
    return items.filter(c => (c.code + ' ' + c.title).toLowerCase().includes(q));
  }

  async function onRefresh() { setRefreshing(true); await load(); setRefreshing(false); }

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ padding:16 }}><Text style={{ color: colors.danger }}>{error}</Text></View>;

  return (
    <FlatList
      data={filtered()}
      keyExtractor={i => i.id}
      style={{ flex:1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding:16 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      ListHeaderComponent={<View style={{ marginBottom:12 }}><TextField placeholder='Search courses' value={search} onChangeText={setSearch} /></View>}
      ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No courses found.</Text>}
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push({ pathname: '/(main)/(admin)/courses/(course)/overview', params: { courseId: item.id } })}>
          <Card padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth:1 }}>
            <Text style={{ fontWeight:'600', color: colors.charcoal }}>{item.code}</Text>
            <Text style={{ color: colors.textMuted }}>{item.title}</Text>
            <Text style={{ color: colors.textMuted, fontSize:12 }}>{item.status}</Text>
          </Card>
        </Pressable>
      )}
    />
  );
}
