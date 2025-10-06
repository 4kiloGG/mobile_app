import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import TagChip from '@/components/primitives/TagChip';
import Card from '@/components/primitives/Card';
import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { getFamily, getFamilyMembers } from '@/services/families';

export default function FamilyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const [family, setFamily] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { colors } = useThemeTokens();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const f = await getFamily(token!, id!);
        const m = await getFamilyMembers(token!, id!);
        if (!mounted) return;
        setFamily(f?.family || null);
        setMembers(m?.items || []);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load family');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [id, token]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.danger }}>{error}</Text></View>;
  if (!family) return <View style={{ padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.charcoal }}>Family not found.</Text></View>;

  return (
    <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}>
      <Text style={{ fontSize:20, fontWeight:'600', marginBottom:8, color: colors.charcoal }}>{family.code} {family.name ? `– ${family.name}` : ''}</Text>
      <FlatList
        data={members}
        keyExtractor={(item) => `${item.student_id}:${item.role}`}
        ListHeaderComponent={<Text style={{ fontWeight:'500', marginBottom:8, color: colors.textMuted }}>Members</Text>}
        ListEmptyComponent={
          <View style={{ flex:1, alignItems:'center', justifyContent:'center', paddingTop: 40 }}>
            <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1 }}>
              <Text style={{ color: colors.textMuted, textAlign: 'center' }}>No members yet.</Text>
            </Card>
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ paddingVertical:8, borderBottomColor: colors.borderSubtle, borderBottomWidth: 1 }}>
            <View style={{ flexDirection:'row', alignItems:'center', marginBottom: 4 }}>
              <TagChip
                label={item.role.charAt(0).toUpperCase() + item.role.slice(1)}
                tone={item.role === 'father' || item.role === 'mother' ? 'accent' : 'neutral'}
                size="sm"
              />
            </View>
            <Text style={{ color: colors.textMuted }}>{item.student_full_name || item.student_id}</Text>
          </View>
        )}
      />
    </View>
  );
}
