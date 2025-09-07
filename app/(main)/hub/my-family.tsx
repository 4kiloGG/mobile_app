import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, FlatList } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import Card from '@/components/primitives/Card';
import TagChip from '@/components/primitives/TagChip';
import { useAuth } from '@/contexts/AuthContext';
import { getMyFamily } from '@/services/families';

export default function MyFamilyScreen() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { colors } = useThemeTokens();

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await getMyFamily(token!);
        if (mounted) setData(res);
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load my family');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) {
    const msg = /401|403|invalid_token/i.test(error) ? 'You are not signed in or your session expired.' : error;
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding: 16 }}>
        <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.textMuted, textAlign: 'center', marginBottom: 8 }}>{msg}</Text>
          <Text style={{ color: colors.charcoal, textAlign: 'center', fontWeight: '600' }}>No family yet</Text>
        </Card>
      </View>
    );
  }
  const family = data?.family;
  const members = data?.members || [];
  if (!family) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg, padding: 16 }}>
        <Card padded style={{ width: '90%', borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Text style={{ color: colors.textMuted, textAlign: 'center', marginBottom: 8 }}>You are not assigned to a family yet.</Text>
          <Text style={{ color: colors.charcoal, textAlign: 'center', fontWeight: '600' }}>No family yet</Text>
        </Card>
      </View>
    );
  }

  return (
    <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}>
      <Text style={{ fontSize:20, fontWeight:'600', marginBottom:8, color: colors.charcoal }}>{family.code} {family.name ? `– ${family.name}` : ''}</Text>
      <FlatList
        data={members}
        keyExtractor={(item) => `${item.student_id}:${item.role}`}
        ListHeaderComponent={<Text style={{ fontWeight:'500', marginBottom:8, color: colors.textMuted }}>Members</Text>}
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
