import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, RefreshControl } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { ForumPost } from '@/schemas/forum/post';
import { fetchForumPosts } from '@/services/forum';
import { ForumPostCard } from '@/components/composite/forum/ForumPostCard';
import { Typography } from '@/components/primitives/Typography';

export default function ForumListScreen() {
  const { colors } = useThemeTokens();
  const [items, setItems] = useState<ForumPost[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetchForumPosts({ limit: 20, cursor: reset ? null : cursor });
      setCursor(res.next_cursor || null);
      setItems(prev => reset ? res.items : [...prev, ...res.items]);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }, [cursor, loading]);

  useEffect(() => { load(true); }, []);

  const onRefresh = useCallback(() => { setRefreshing(true); load(true).finally(()=>setRefreshing(false)); }, [load]);

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, paddingTop: 56 }}>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 72 }}
        renderItem={({ item }) => <ForumPostCard post={item} onPress={()=>{}} />}
        ItemSeparatorComponent={()=> <View style={{ height: 12 }} />}
        onEndReachedThreshold={0.6}
        onEndReached={() => { if (cursor) load(); }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={<Typography variant="headingLg" className="mb-4 px-1">Forum</Typography>}
        ListEmptyComponent={!loading ? <Typography className="px-1 mt-10 text-center text-muted-foreground">No discussions yet.</Typography> : null}
      />
    </View>
  );
}
