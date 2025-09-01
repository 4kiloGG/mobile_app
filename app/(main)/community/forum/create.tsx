import React from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { ForumPostComposer } from '@/components/forms/forum/ForumPostComposer';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { emit, AppEvents } from '@/utils/appEvents';

export default function ForumCreateScreen() {
  const { isAuthenticated } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();

  if (!isAuthenticated) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', padding:24 }}>
        <Typography variant="bodySmMuted">Sign in to start a discussion.</Typography>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop:56, paddingBottom:72 }}>
      <View style={{ paddingHorizontal:16 }}>
        <View style={{ backgroundColor: colors.surface, borderRadius:18, padding:20, borderWidth:1, borderColor: colors.lemongrass + '40' }}>
          <ForumPostComposer onCreated={(post)=> { emit(AppEvents.FORUM_CHANGED); router.replace({ pathname: '/(main)/community/forum/[id]', params: { id: post.id } }); }} />
        </View>
      </View>
    </ScrollView>
  );
}
