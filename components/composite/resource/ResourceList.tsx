import React, { useState } from 'react';
import { View, ScrollView, Pressable, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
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
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View className="flex-row items-center justify-between mb-6">
        <Typography variant="headingLg" className="font-inter-semibold">{title}</Typography>
        {isAdmin && (
          <Pressable onPress={() => router.push(`${path}/new` as any)}>
            <Typography className="text-blue-500">Add</Typography>
          </Pressable>
        )}
      </View>

      <TextInput
        placeholder="Search by title"
        placeholderTextColor={colors.forest || '#9CA3AF'}
        value={query}
        onChangeText={setQuery}
        style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111', marginBottom:12 }}
      />

      {loading ? (
        <View>
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
          <Skeleton width="100%" height={70} className="rounded-2xl mb-3" />
        </View>
      ) : null}

      {error ? <LoadError message={error.message} onRetry={items.length > 0 && hasMore ? loadMore : refresh} /> : null}

      {isEmpty ? (
        <Typography className="mt-10 text-center text-muted-foreground">No resources found.</Typography>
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
                <Typography className="text-blue-500">Edit</Typography>
              </Pressable>
            )}
          </View>
          </Pressable>
        </Card>
      ))}

      {hasMore && !error ? (
        <Pressable onPress={loadMore} style={{ paddingVertical:12, alignItems:'center', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
          {loadingMore ? <ActivityIndicator color={colors.forest || '#111'} /> : <Typography>Load more</Typography>}
        </Pressable>
      ) : null}
    </ScrollView>
  );
}
