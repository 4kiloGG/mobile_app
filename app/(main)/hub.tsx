import React, { useEffect, useState, useCallback } from 'react';
import { ScrollView, RefreshControl, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import MyFamilyCard from '@/components/composite/family/MyFamilyCard';
import { getMyFamily } from '@/services/families';
import { FamilyWithMembers } from '@/schemas/family';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function HubScreen() {
  const { token, user } = useAuth();
  const { colors } = useThemeTokens();
  const [family, setFamily] = useState<FamilyWithMembers | null | undefined>();
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getMyFamily(token);
      setFamily(res.family as any);
    } catch {
      setFamily(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => { load(); }, [load]);
  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, [load]);

  return (
    <ScrollView style={{ flex:1 }} contentContainerStyle={{ paddingBottom: 64, backgroundColor: colors.bg }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}> 
      <View className="pt-10 px-5 mb-6">
        <Typography variant="headingLg" className="font-inter-semibold mb-1">Hub</Typography>
        <Typography variant="bodySmMuted">Central place for your family & more</Typography>
      </View>
      <View className="px-5">
        <MyFamilyCard family={family || null} loading={loading && !family} />
      </View>
    </ScrollView>
  );
}
