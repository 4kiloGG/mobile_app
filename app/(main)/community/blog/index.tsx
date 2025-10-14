import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, RefreshControl } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { BlogPost } from '@/schemas/blog/post';
import { fetchBlogPosts } from '@/services/blog';
import { BlogPostCard } from '@/components/composite/blog/BlogPostCard';
import { Typography } from '@/components/primitives/Typography';
import { TouchableOpacity } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { listen, AppEvents } from '@/utils/appEvents';
import { useRouter } from 'expo-router';

export default function BlogListScreen() {
  const { colors } = useThemeTokens();
  const { isAdmin, token } = useAuth();
  const [items, setItems] = useState<BlogPost[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const load = useCallback(async (reset = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await fetchBlogPosts(
        { limit: 20, cursor: reset ? null : cursor, includeDrafts: isAdmin },
        token ?? undefined
      );
      setCursor(res.next_cursor || null);
      setItems(prev => reset ? res.items : [...prev, ...res.items]);
    } catch (e) { console.warn(e); }
    finally { setLoading(false); }
  }, [cursor, loading, isAdmin, token]);

  useEffect(() => { load(true); }, []);
  useEffect(() => {
    const off = listen(AppEvents.BLOG_CHANGED, () => load(true));
    return () => { off(); };
  }, [load]);

  const onRefresh = useCallback(() => { setRefreshing(true); load(true).finally(()=>setRefreshing(false)); }, [load]);

  return (
    <View style={{ flex:1, backgroundColor: colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={item => item.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 72 }}
        renderItem={({ item }) => <BlogPostCard post={item} onPress={(p)=> router.push({ pathname: '/(main)/community/blog/[slug]', params: { slug: p.id } })} />}
        ItemSeparatorComponent={()=> <View style={{ height: 12 }} />}
        onEndReachedThreshold={0.6}
        onEndReached={() => { if (cursor) load(); }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={
          <View className="px-1 mb-4 flex-row items-center justify-between">
            <Typography variant="headingLg">Blog</Typography>
            {isAdmin && (
              <TouchableOpacity onPress={()=> router.push('/(main)/community/blog/create')} className="px-3 py-1 rounded-md bg-primary">
                <Typography className="text-white" variant="bodySm">New</Typography>
              </TouchableOpacity>
            )}
          </View>
        }
        ListEmptyComponent={!loading ? <Typography className="px-1 mt-10 text-center text-muted-foreground">No posts yet.</Typography> : null}
      />
    </View>
  );
}
