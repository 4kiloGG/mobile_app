import { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, FlatList } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { listFamilies } from '@/services/families';
import { useRouter } from 'expo-router';

export default function FamiliesListScreen() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { colors } = useThemeTokens();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await listFamilies(token!);
        if (mounted) setData(res);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load families');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.danger }}>{error}</Text></View>;
  const items = data?.items || [];
  return (
    <FlatList
      data={items}
      keyExtractor={(item: any) => item.id}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16 }}
      ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No families found.</Text>}
      renderItem={({ item }) => (
        <Pressable
          style={{ padding:16, marginBottom:12, borderRadius:12, backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth: 1 }}
          onPress={() => router.push({ pathname: '/(admin)/families/[id]', params: { id: item.id } })}
        >
          <Text style={{ fontWeight: '600', color: colors.charcoal }}>{item.code}</Text>
          {item.name ? <Text style={{ color: colors.textMuted }}>{item.name}</Text> : null}
        </Pressable>
      )}
    />
  );
}
