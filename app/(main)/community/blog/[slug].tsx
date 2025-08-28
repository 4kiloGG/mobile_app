import React, { useEffect, useState } from 'react';
import { View, ScrollView, Image, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchBlogPost } from '@/services/blog';
import Markdown from 'react-native-markdown-display';
import type { BlogPost } from '@/schemas/blog/post';

export default function BlogDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useThemeTokens();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:80 }}>
      <View style={{ paddingHorizontal:20 }}>
        <Typography variant="headingLg" className="mb-3">{post.title}</Typography>
        {!!post.hero_image_url && <Image source={{ uri: post.hero_image_url }} style={{ width:'100%', height:200, borderRadius:12 }} />}
        {!!post.summary && <Typography variant="bodySmMuted" className="mt-3 mb-4">{post.summary}</Typography>}
      </View>
      <View style={{ paddingHorizontal:20 }}>
        <Markdown style={{ body: { color: colors.charcoal } }}>{post.body_markdown}</Markdown>
      </View>
    </ScrollView>
  );
}
