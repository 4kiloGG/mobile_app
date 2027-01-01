import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import Select from '@/components/primitives/Select';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { listApostles, listFamilies } from '@/services/families';

export default function FamiliesListScreen() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const [search, setSearch] = useState('');
  const [apostle, setApostle] = useState<string | null>(null);
  const [apostleOptions, setApostleOptions] = useState<{ label: string; value: string }[]>([
    { label: 'All', value: '' },
  ]);

  const load = useCallback(
    async (isRefresh = false) => {
      if (!token) return;
      try {
        setError(null);
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [res, ap] = await Promise.all([listFamilies(token), listApostles(token)]);
        setData(res);
        const opts = [{ label: 'All', value: '' }].concat(
          (ap?.items || []).map((a: any) => ({ label: a.label || a.id, value: a.id })),
        );
        setApostleOptions(opts);
      } catch (e: any) {
        setError(e?.message || 'Failed to load families');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const allItems = data?.items || [];
  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allItems.filter((f: any) => {
      const hay = `${f.code} ${f.name || ''}`.toLowerCase();
      const matchesSearch = !q || hay.includes(q);
      const matchesApostle = apostle ? f.apostle_id === apostle : true;
      return matchesSearch && matchesApostle;
    });
  }, [allItems, search, apostle]);

  const isFiltered = search.trim().length > 0 || Boolean(apostle);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Families"
        subtitle="Browse families and filter by apostle"
        icon="people-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList
        data={items}
        keyExtractor={(item: any) => item.id}
        contentContainerStyle={{
          padding: spacing[4],
          gap: spacing[3],
          paddingBottom: 112,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void load(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            <SearchBar
              placeholder="Search families…"
              accessibilityLabel="Search families"
              value={search}
              onChangeText={setSearch}
            />
            <Select
              label="Filter by Apostle"
              placeholder="All apostles"
              value={(apostle ?? '') as any}
              onChange={v => setApostle(v || null)}
              options={apostleOptions as any}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ListSkeleton count={4} />
          ) : error ? (
            <LoadError message={error} onRetry={() => void load()} />
          ) : isFiltered && allItems.length > 0 ? (
            <EmptyState
              compact
              icon="search-outline"
              title="No Matching Families"
              description="Try clearing your search or apostle filter."
              action={
                <Button
                  title="Clear filters"
                  variant="outline"
                  onPress={() => {
                    setSearch('');
                    setApostle(null);
                  }}
                />
              }
            />
          ) : (
            <EmptyState
              compact
              icon="people-outline"
              title="No Families Found"
              description="Families will appear here once created or allocated."
            />
          )
        }
        renderItem={({ item }: { item: any }) => (
          <Card padded={false} style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={item.name ? `${item.code} ${item.name}` : item.code}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() => router.push({ pathname: '/(main)/(admin)/families/[id]', params: { id: item.id } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 68,
                paddingHorizontal: 16,
                paddingVertical: 12,
                gap: 12,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary + '16',
                }}
              >
                <Ionicons name="home-outline" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Typography
                  variant="bodyMd"
                  style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
                >
                  {item.code}
                </Typography>
                {item.name ? <Typography variant="bodySmMuted">{item.name}</Typography> : null}
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          </Card>
        )}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
