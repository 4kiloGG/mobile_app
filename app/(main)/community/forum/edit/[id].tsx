import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, ScrollView } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchForumPost } from '@/services/forum';
import type { ForumPost } from '@/schemas/forum/post';
import ForumPostEditor from '@/components/forms/forum/ForumPostEditor';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { emit, AppEvents } from '@/utils/appEvents';

export default function ForumEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, user } = useAuth();
  const { colors } = useThemeTokens();
  const [post, setPost] = useState<ForumPost | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    (async () => {
      try { const p = await fetchForumPost(id); setPost(p); }
      catch(e){ console.warn(e);} finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator /></View>;
  if (!post) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Typography>Not found.</Typography></View>;
  if (!(isAuthenticated && user && user.id === post.author_user_id)) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Typography variant="bodySmMuted">Not allowed.</Typography></View>;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:72 }}>
      <View style={{ paddingHorizontal:16 }}>
        <View style={{ backgroundColor: colors.surface, borderRadius:18, padding:20, borderWidth:1, borderColor: colors.lemongrass + '40' }}>
          <ForumPostEditor initial={post} onSaved={(p)=> { emit(AppEvents.FORUM_CHANGED); router.replace({ pathname: '/(main)/community/forum/[id]', params: { id: p.id } }); }} />
        </View>
      </View>
    </ScrollView>
  );
}