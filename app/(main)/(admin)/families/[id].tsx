import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getFamily, getFamilyMembers } from '@/services/families';

export default function FamilyDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();

  const [family, setFamily] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError(null);
    try {
      const [f, m] = await Promise.all([
        getFamily(token, id),
        getFamilyMembers(token, id),
      ]);
      setFamily(f?.family || null);
      setMembers(m?.items || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load family');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const header = (
    <ProfessionalHeader
      title={family?.code || 'Family Details'}
      subtitle={family?.name || 'Family roster & leaders'}
      icon="people-outline"
      onBack={() => router.back()}
    />
  );

  if (loading && !family) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={3} />
        </View>
      </View>
    );
  }

  if (error && !family) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={error} onRetry={() => void load()} />
        </View>
      </View>
    );
  }

  if (!family) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <EmptyState
            icon="people-outline"
            title="Family not found"
            description="This family could not be found."
          />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {header}
      <FlatList
        data={members}
        keyExtractor={(item) => `${item.student_id}:${item.role}`}
        contentContainerStyle={{ padding: horizontalPad, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <Typography
            variant="bodySm"
            style={{ fontFamily: 'Inter_600SemiBold', color: colors.textMuted, marginBottom: 8 }}
          >
            Members ({members.length})
          </Typography>
        }
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No members yet"
            description="Members assigned to this family will appear here."
          />
        }
        renderItem={({ item }) => {
          const isLeader = item.role === 'father' || item.role === 'mother';
          const label = item.role.charAt(0).toUpperCase() + item.role.slice(1);
          return (
            <View
              style={{
                paddingVertical: 12,
                borderBottomColor: colors.borderSubtle,
                borderBottomWidth: 1,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <Typography variant="body" style={{ color: colors.charcoal, flex: 1 }}>
                {item.student_full_name || item.student_id}
              </Typography>
              <StatusBadge label={label} tone={isLeader ? 'info' : 'neutral'} />
            </View>
          );
        }}
      />
    </View>
  );
}
