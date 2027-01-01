import React, { useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import Skeleton from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useResources } from '@/hooks/useContentLists';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { ResourceType } from '@/services/resources';

interface ResourceListProps {
  type: ResourceType;
  title: string;
  /** Route of this part of the library, such as /(main)/more/resources/songs. */
  path: string;
}

export function ResourceList({ type, title, path }: ResourceListProps) {
  const { colors } = useThemeTokens();
  const { isAdmin } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const search = useDebouncedValue(query.trim());
  const { items, loading, refreshing, loadingMore, error, hasMore, isEmpty, refresh, loadMore } = useResources(type, search);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={title}
        icon="library-outline"
        onBack={() => router.back()}
        rightActions={isAdmin ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add to ${title}`}
            onPress={() => router.push(`${path}/new` as any)}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </Pressable>
        ) : undefined}
      />
    <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <SearchBar placeholder="Search by title" accessibilityLabel={`Search ${title}`} value={query} onChangeText={setQuery} style={{ marginBottom: 12 }} />

      {loading ? (
        <View>
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
        </View>
      ) : null}

      {error ? <LoadError message={error.message} onRetry={items.length > 0 && hasMore ? loadMore : refresh} /> : null}

      {isEmpty ? (
        <Typography variant="bodySmMuted" className="mt-10 text-center">No resources found.</Typography>
      ) : null}

      {items.map((it) => (
        <Card key={it.id} className="mb-3" padded>
          <Pressable onPress={() => router.push(`${path}/${it.id}` as any)}>
          <View className="flex-row items-center justify-between">
            <View>
              <Typography className="font-inter-semibold">{it.title}</Typography>
              {it.media_url ? <Typography variant="bodySmMuted">External link</Typography> : null}
              {it.author ? <Typography variant="bodySmMuted">{it.author} {it.year ? `• ${it.year}` : ''}</Typography> : null}
            </View>
            {isAdmin && (
              <Pressable onPress={() => router.push(`${path}/${it.id}/edit` as any)}>
                <Typography variant="bodySm" style={{ color: colors.primary }}>Edit</Typography>
              </Pressable>
            )}
          </View>
          </Pressable>
        </Card>
      ))}

      {hasMore && !error ? (
        <Pressable onPress={loadMore} style={{ paddingVertical:12, alignItems:'center', borderRadius:8, borderWidth:1, borderColor: colors.borderSubtle }}>
          {loadingMore ? <ActivityIndicator color={colors.primary} /> : <Typography>Load more</Typography>}
        </Pressable>
      ) : null}
    </ScrollView>
    </View>
  );
}
