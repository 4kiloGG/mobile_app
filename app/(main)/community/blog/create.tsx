import React from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { BlogPostEditor } from '@/components/forms/blog/BlogPostEditor';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { emit, AppEvents } from '@/utils/appEvents';

export default function BlogCreateScreen() {
  const { isAdmin } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();

  if (!isAdmin) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', padding:24 }}>
        <Typography variant="bodySmMuted">You need admin privileges to create blog posts.</Typography>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:72 }}>
      <View style={{ paddingHorizontal:16 }}>
        <View style={{ backgroundColor: colors.surface, borderRadius:18, padding:20, borderWidth:1, borderColor: colors.lemongrass + '40' }}>
          <BlogPostEditor mode="create" onSaved={(post)=> { emit(AppEvents.BLOG_CHANGED); router.replace({ pathname: '/(main)/community/blog/[slug]', params: { slug: post.slug } }); }} />
        </View>
      </View>
    </ScrollView>
  );
}
