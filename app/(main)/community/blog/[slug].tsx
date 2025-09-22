import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchBlogPost } from '@/services/blog';
import { useAuth } from '@/contexts/AuthContext';
import { updateBlogPost, deleteBlogPost } from '@/services/blog/admin';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import type { BlogPost } from '@/schemas/blog/post';
import { emit, AppEvents } from '@/utils/appEvents';

export default function BlogDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useThemeTokens();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const { isAdmin, token } = useAuth();
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (!slug) return;
    (async () => {
      try { const p = await fetchBlogPost(slug); setPost(p); }
      catch (e) { console.warn(e); }
      finally { setLoading(false); }
    })();
  }, [slug]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator /></View>;
  if (!post) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Typography>Not found.</Typography></View>;

  const publish = async () => {
    if (!post || !token) return;
    setPublishing(true);
    try {
  const updated = await updateBlogPost(post.id, { status: 'published' }, token);
  setPost(updated); emit(AppEvents.BLOG_CHANGED);
    } catch (e) { console.warn(e); }
    finally { setPublishing(false); }
  };

  const confirmDelete = () => {
    if (!post || !token) return;
    Alert.alert('Delete Post', 'Are you sure? This will remove the post (soft delete).', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await deleteBlogPost(post.id, token); emit(AppEvents.BLOG_CHANGED); router.replace('/(main)/community/blog'); } catch (e) { console.warn(e); }
      } }
    ]);
  };

  const surface = { backgroundColor: colors.surface, borderRadius: 18, padding: 20 };
  const chipBg = post.status !== 'published' ? (colors.accentYellow || '#E3B341') : colors.primary;
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:96 }}>
      <View style={{ paddingHorizontal:16 }}>
        <View style={[surface, { marginBottom: 16, borderWidth:1, borderColor: colors.lemongrass + '40' }]}>        
          <View className="flex-row items-center mb-3 flex-wrap">
            <Typography variant="headingLg" className="flex-shrink" style={{ flex: 1 }}>{post.title}</Typography>
            <View style={{ backgroundColor: chipBg, paddingHorizontal:10, paddingVertical:4, borderRadius: 999, marginLeft: 12 }}>
              <Typography variant="bodySm" className="text-white capitalize">{post.status}</Typography>
            </View>
          </View>
  {(isAdmin || post.author_user_id === (/* author match placeholder; user id from auth ctx if available */ (null as any))) && (
          <View className="flex-row mb-4">
            {post.status !== 'published' && (
              <TouchableOpacity disabled={publishing} onPress={publish} className="mr-3 px-3 py-2 rounded-md bg-primary">
                <Typography className="text-white" variant="bodySm">{publishing ? 'Publishing...' : 'Publish'}</Typography>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={confirmDelete} className="mr-3 px-3 py-2 rounded-md bg-red-600">
              <Typography className="text-white" variant="bodySm">Delete</Typography>
            </TouchableOpacity>
          </View>
        )}
        {!!post.hero_image_url && <Image source={{ uri: post.hero_image_url }} style={{ width:'100%', height:200, borderRadius:14, marginBottom:16 }} />}
        {!!post.summary && <Typography variant="bodySmMuted" className="mb-2">{post.summary}</Typography>}
        <MarkdownRenderer content={post.body_markdown} />
        </View>
      </View>
    </ScrollView>
  );
}
