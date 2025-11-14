import React, { useEffect, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert } from 'react-native';
import { ActivityIndicator } from 'react-native';
import { Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, updateResource, deleteResource } from '@/services/resources';
import { emit } from '@/utils/events';

export default function SongsEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    getResource(String(id), token || undefined).then((r) => {
      setTitle(r.title || '');
      setMediaUrl(r.media_url || '');
      setLyrics(r.lyrics_text || '');
    }).catch(() => {});
  }, [id, token]);

  const onSave = async () => {
    if (!isAdmin || !id) return;
    if (!title.trim() || !mediaUrl.trim() || !lyrics.trim()) { Alert.alert('Validation', 'All fields are required'); return; }
    try {
      setSaving(true);
      await updateResource(String(id), { title: title.trim(), media_url: mediaUrl.trim(), lyrics_text: lyrics }, token || undefined);
      emit('resource.changed');
      router.back();
    } catch (e: any) { Alert.alert('Error', e?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const onDelete = async () => {
    if (!isAdmin || !id) return;
    if (Platform.OS === 'web') {
      const ok = (window as any).confirm?.('Delete this resource?');
      if (!ok) return;
      try {
        setDeleting(true);
  await deleteResource(String(id), token || undefined);
  emit('resource.changed');
  router.replace('/(main)/more/resources/songs' as any);
      } catch (e: any) {
        Alert.alert('Error', e?.message || 'Failed to delete');
      } finally {
        setDeleting(false);
      }
    } else {
      Alert.alert('Delete Resource', 'Are you sure you want to delete this resource?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: async () => {
            try {
              setDeleting(true);
              await deleteResource(String(id), token || undefined);
              emit('resource.changed');
              router.replace('/(main)/more/resources/songs' as any);
            } catch (e: any) {
              Alert.alert('Error', e?.message || 'Failed to delete');
            } finally {
              setDeleting(false);
            }
          } }
      ]);
    }
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">Edit Orthodox Chant</Typography>
      <View style={{ gap: 12 }}>
        <TextInput placeholder="Title" value={title} onChangeText={setTitle} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Media URL (YouTube, etc.)" value={mediaUrl} onChangeText={setMediaUrl} autoCapitalize='none' autoCorrect={false} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Lyrics" value={lyrics} onChangeText={setLyrics} multiline style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, minHeight:140, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <Pressable onPress={onSave} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8 }}>
          {saving ? <ActivityIndicator color="#fff" /> : <Typography className="text-white">Save</Typography>}
        </Pressable>
        {isAdmin ? (
          <Pressable disabled={deleting} onPress={onDelete} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#dc2626', borderRadius:8, opacity: deleting ? 0.7 : 1 }}>
            {deleting ? <ActivityIndicator color="#fff" /> : <Typography className="text-white">Delete</Typography>}
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}
