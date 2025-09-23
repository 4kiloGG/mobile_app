import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchBlogPostById } from '@/services/blog';
import type { BlogPost } from '@/schemas/blog/post';
import { BlogPostEditor } from '@/components/forms/blog/BlogPostEditor';
import { emit, AppEvents } from '@/utils/appEvents';

export default function BlogEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!id || !token) return;
    (async () => {
      try { const p = await fetchBlogPostById(id as string, token); setPost(p); }
      catch (e) { console.warn(e); }
      finally { setLoading(false); }
    })();
  }, [id, token]);

  // Fallback simple not-authorized UI
  if (!isAdmin) return <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}><Typography variant="bodySmMuted">Admin only.</Typography></View>;
  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}><ActivityIndicator /></View>;
  if (!post) return <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}><Typography>Not found.</Typography></View>;

  return <BlogPostEditor mode="edit" initial={post || undefined} onSaved={(p)=> { emit(AppEvents.BLOG_CHANGED); router.replace({ pathname: '/(main)/community/blog/[slug]', params: { slug: p.slug } }); }} />;
}