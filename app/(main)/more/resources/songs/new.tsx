import React, { useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { contentKeys } from '@/services/cache/keys-content';
import { createResource } from '@/services/resources';

export default function SongsNewScreen() {
  const { isAdmin, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [lyrics, setLyrics] = useState('');

  const onSave = async () => {
    if (!isAdmin) return;
    if (!title.trim()) { Alert.alert('Validation', 'Title is required'); return; }
    if (!mediaUrl.trim() || !lyrics.trim()) { Alert.alert('Validation', 'Media URL and Lyrics are required'); return; }
    try {
      await createResource({ type: 'song', title: title.trim(), media_url: mediaUrl.trim(), lyrics_text: lyrics }, token || undefined);
      void client.invalidateQueries({ queryKey: contentKeys.library.lists() });
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create');
    }
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">New Orthodox Chant</Typography>
      <View style={{ gap: 12 }}>
  <TextInput placeholder="Title" placeholderTextColor={colors.textPlaceholder} value={title} onChangeText={setTitle} style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
  <TextInput placeholder="Media URL (YouTube, etc.)" placeholderTextColor={colors.textPlaceholder} value={mediaUrl} onChangeText={setMediaUrl} autoCapitalize='none' autoCorrect={false} style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
  <TextInput placeholder="Lyrics" placeholderTextColor={colors.textPlaceholder} value={lyrics} onChangeText={setLyrics} multiline style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, minHeight:140, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
        <Pressable onPress={onSave} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8 }}>
          <Typography className="text-white">Save</Typography>
        </Pressable>
      </View>
    </ScrollView>
  );
}
