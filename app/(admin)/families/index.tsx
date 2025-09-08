import { useEffect, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, FlatList } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import TextField from '@/components/primitives/TextField';
import Card from '@/components/primitives/Card';
import Select from '@/components/primitives/Select';
import { listApostles } from '@/services/families';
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
  const [search, setSearch] = useState('');
  const [apostle, setApostle] = useState<string | null>(null);
  const [apostleOptions, setApostleOptions] = useState<{label:string; value:string}[]>([{ label: 'All', value: '' }]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await listFamilies(token!);
        if (mounted) setData(res);
  const ap = await listApostles(token!);
  const opts = [{ label: 'All', value: '' }].concat((ap?.items || []).map((a:any) => ({ label: a.label || a.id, value: a.id })));
  if (mounted) setApostleOptions(opts);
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
  const items = (data?.items || []).filter((f: any) => {
    const hay = `${f.code} ${f.name || ''}`.toLowerCase();
    const matchesSearch = hay.includes(search.toLowerCase());
    const matchesApostle = apostle ? f.apostle_id === apostle : true;
    return matchesSearch && matchesApostle;
  });
  return (
    <FlatList
      data={items}
      keyExtractor={(item: any) => item.id}
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: 16 }}
      ListHeaderComponent={
        <View style={{ marginBottom: 12 }}>
          <TextField placeholder="Search families" value={search} onChangeText={setSearch} />
          <Select
            label="Filter by Apostle"
            placeholder="All apostles"
            value={(apostle ?? '') as any}
            onChange={(v) => setApostle(v || null)}
            options={apostleOptions as any}
          />
        </View>
      }
      ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No families found.</Text>}
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push({ pathname: '/(admin)/families/[id]', params: { id: item.id } })}>
          <Card padded style={{ marginBottom:12, borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Text style={{ fontWeight: '600', color: colors.charcoal }}>{item.code}</Text>
            {item.name ? <Text style={{ color: colors.textMuted }}>{item.name}</Text> : null}
          </Card>
        </Pressable>
      )}
    />
  );
}
