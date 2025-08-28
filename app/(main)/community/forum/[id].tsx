import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchForumPost, fetchForumComments } from '@/services/forum';
import Markdown from 'react-native-markdown-display';
import type { ForumPost, ForumComment } from '@/schemas/forum/post';

export default function ForumDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useThemeTokens();
  const [post, setPost] = useState<ForumPost | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try { const p = await fetchForumPost(id); setPost(p); const cs = await fetchForumComments(p.id, { limit: 50 }); setComments(cs.items); }
      catch (e) { console.warn(e); }
      finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator /></View>;
  if (!post) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Typography>Not found.</Typography></View>;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:80 }}>
      <View style={{ paddingHorizontal:20 }}>
        <Typography variant="headingLg" className="mb-3">{post.title}</Typography>
        <Typography variant="bodySmMuted" className="mb-2">Category: {post.category}</Typography>
        <Markdown style={{ body: { color: colors.charcoal } }}>{post.body_markdown}</Markdown>
        <View className="mt-8">
          <Typography variant="headingSm" className="mb-2">Comments</Typography>
          {comments.length === 0 && <Typography variant="bodySmMuted">No comments yet.</Typography>}
          {comments.map(c => (
            <View key={c.id} className="mb-4">
              <Typography variant="bodySm" className="font-semibold mb-1">User {c.author_user_id.slice(0,6)}</Typography>
              <Typography variant="bodySmMuted">{c.body_markdown}</Typography>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
