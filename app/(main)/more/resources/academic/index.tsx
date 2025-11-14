import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, Pressable, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { listResources } from '@/services/resources';
import Skeleton from '@/components/primitives/Skeleton';
import { on } from '@/utils/events';

export default function AcademicResourcesScreen() {
  const { colors } = useThemeTokens();
  const { isAdmin, token } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async (opts?: { reset?: boolean }) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listResources({ type: 'academic', q: query || null, limit: 20, cursor: opts?.reset ? null : cursor }, token || undefined);
      setCursor(res.next_cursor || null);
      setItems(prev => opts?.reset ? res.items : [...prev, ...res.items]);
    } catch (e: any) {
      setError(e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [cursor, query, token, loading]);

  useEffect(() => { load({ reset: true }); }, [token]);

  // Auto-refresh on global resource changes
  useEffect(() => {
    const off = on('resource.changed', () => load({ reset: true }));
    return off;
  }, [load]);

  // Debounce search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => { load({ reset: true }); }, 350);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query]);

  const onRefresh = useCallback(() => { setRefreshing(true); load({ reset: true }).finally(() => setRefreshing(false)); }, [load]);

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="flex-row items-center justify-between mb-6">
        <Typography variant="headingLg" className="font-inter-semibold">Academic Files</Typography>
        {isAdmin && (
          <Pressable onPress={() => router.push({ pathname: '/(main)/more/resources/academic/new' } as any)}>
            <Typography className="text-blue-500">Add</Typography>
          </Pressable>
        )}
      </View>

      {/* Search */}
      <TextInput
        placeholder="Search by title"
        placeholderTextColor={colors.olive || '#9CA3AF'}
        value={query}
        onChangeText={setQuery}
        style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111', marginBottom:12 }}
      />

      {/* Loading skeletons */}
      {loading && items.length === 0 ? (
        <View>
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
        </View>
      ) : null}

      {/* Error */}
      {error && !loading ? (
        <Typography className="text-red-500 mb-3">{error}</Typography>
      ) : null}

      {/* Empty */}
      {!loading && !error && items.length === 0 ? (
        <Typography className="mt-10 text-center text-muted-foreground">No resources found.</Typography>
      ) : null}

      {items.map((it) => (
        <Card key={it.id} className="mb-3" padded>
          <Pressable onPress={() => router.push({pathname: '/(main)/more/resources/academic/[id]', params: { id: it.id } } as any)}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">{it.title}</Typography>
              {it.author ? <Typography variant="bodySmMuted">{it.author} {it.year ? `• ${it.year}` : ''}</Typography> : null}
            </View>
            {isAdmin && (
              <Pressable onPress={() => router.push({ pathname: '/(main)/more/resources/academic/[id]/edit', params: { id: it.id } })}>
                <Typography className="text-blue-500">Edit</Typography>
              </Pressable>
            )}
          </View>
          </Pressable>
        </Card>
      ))}

      {/* Pagination */}
      {cursor ? (
        <Pressable onPress={() => load()} style={{ paddingVertical:12, alignItems:'center', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
          {loading ? <ActivityIndicator color={colors.forest || '#111'} /> : <Typography>Load more</Typography>}
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
