import React, { useEffect, useState } from 'react';
import { View, ScrollView, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { fetchForumPost, fetchForumComments } from '@/services/forum';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useAuth } from '@/contexts/AuthContext';
import { deleteForumPost } from '@/services/forum/mutations';
import { emit, AppEvents } from '@/utils/appEvents';
import type { ForumPost, ForumComment } from '@/schemas/forum/post';

export default function ForumDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useThemeTokens();
  const { token, isAuthenticated, user } = useAuth();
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

  const surface = { backgroundColor: colors.surface, borderRadius: 18, padding: 20 };
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:96 }}>
      <View style={{ paddingHorizontal:16 }}>
        <View style={[surface, { marginBottom: 16, borderWidth:1, borderColor: colors.lemongrass + '40' }]}>        
          <Typography variant="headingLg" className="mb-2">{post.title}</Typography>
          <Typography variant="bodySmMuted" className="mb-4">Category: {post.category}</Typography>
          {(isAuthenticated && user && post.author_user_id === user.id) && (
            <View className="flex-row mb-4">
              <TouchableOpacity onPress={() => {/* navigate to edit route */}} className="mr-3 px-3 py-2 rounded-md bg-primary">
                <Typography className="text-white" variant="bodySm">Edit</Typography>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => {
                if (!token) return;
                Alert.alert('Delete Post','Are you sure?', [
                  { text:'Cancel', style:'cancel' },
                  { text:'Delete', style:'destructive', onPress: async () => { try { await deleteForumPost(post.id, token); emit(AppEvents.FORUM_CHANGED); } catch(e){ console.warn(e); } } }
                ]);
              }} className="mr-3 px-3 py-2 rounded-md bg-red-600">
                <Typography className="text-white" variant="bodySm">Delete</Typography>
              </TouchableOpacity>
            </View>
          )}
          <MarkdownRenderer content={post.body_markdown} />
        </View>
        <View style={[surface, { marginBottom: 24, borderWidth:1, borderColor: colors.lemongrass + '40' }]}>        
          <Typography variant="headingSm" className="mb-2">Comments</Typography>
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
