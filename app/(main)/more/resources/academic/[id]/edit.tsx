import React, { useEffect, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, updateResource, uploadResourceAsset, deleteResource } from '@/services/resources';
import { emit } from '@/utils/events';
import * as DocumentPicker from 'expo-document-picker';

export default function AcademicEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getResource(String(id), token || undefined).then((r) => {
      setTitle(r.title || '');
      setAuthor(r.author || '');
      setYear(r.year ? String(r.year) : '');
      setDescription(r.description || '');
    }).catch(() => {});
  }, [id, token]);

  const onSave = async () => {
    if (!isAdmin || !id) return;
    if (!title.trim()) { Alert.alert('Validation', 'Title is required'); return; }
    try {
      setSaving(true);
      await updateResource(String(id), {
        title: title.trim(),
        author: author || undefined,
        year: year ? Number(year) : undefined,
        description: description || undefined
      }, token || undefined);
  emit('resource.changed');
      router.back();
    } catch (e: any) { Alert.alert('Error', e?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const pickAndUpload = async () => {
    if (!isAdmin || !id) return;
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/*'] });
    if (res.canceled || !res.assets?.length) return;
    const file = res.assets[0];
    const ext = (file.name || '').toLowerCase();
    const kind: 'pdf' | 'doc' | 'image' = ext.endsWith('.pdf') ? 'pdf' : (ext.endsWith('.doc') || ext.endsWith('.docx')) ? 'doc' : 'image';
    try {
      setUploading(true);
      await uploadResourceAsset(String(id), kind, { uri: file.uri, name: file.name, type: file.mimeType }, token || undefined);
      Alert.alert('Uploaded', 'File uploaded successfully.');
    emit('resource.changed');
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  };

  const onDelete = async () => {
    if (!isAdmin || !id) return;
    if (Platform.OS === 'web') {
      // RN Alert with multiple buttons isn't supported on web; use confirm.
      const ok = (window as any).confirm?.('Delete this resource?');
      if (!ok) return;
      try {
        setDeleting(true);
  await deleteResource(String(id), token || undefined);
  emit('resource.changed');
  router.replace('/(main)/more/resources/academic' as any);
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
              router.replace('/(main)/more/resources/academic' as any);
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
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">Edit Academic Resource</Typography>
      <View style={{ gap: 12 }}>
        <TextInput placeholder="Title" value={title} onChangeText={setTitle} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Author" value={author} onChangeText={setAuthor} style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Year" value={year} onChangeText={setYear} keyboardType="numeric" style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <TextInput placeholder="Description" value={description} onChangeText={setDescription} multiline style={{ borderWidth:1, borderColor: colors.forest || '#E5E7EB', borderRadius:8, padding:12, minHeight:100, backgroundColor: colors.surface || '#fff', color: colors.forest || '#111' }} />
        <Pressable disabled={saving} onPress={onSave} style={{ paddingVertical:12, alignItems:'center', backgroundColor: saving ? '#1e3a8a' : '#2563eb', borderRadius:8, opacity: saving ? 0.7 : 1 }}>
          {saving ? <ActivityIndicator color="#fff" /> : <Typography className="text-white">Save</Typography>}
        </Pressable>
        {isAdmin ? (
          <Pressable onPress={pickAndUpload} style={{ paddingVertical:12, alignItems:'center', backgroundColor: colors.surface || '#fff', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
            {uploading ? <ActivityIndicator color={colors.forest || '#111'} /> : <Typography>Upload file</Typography>}
          </Pressable>
        ) : null}
        {isAdmin ? (
          <Pressable disabled={deleting} onPress={onDelete} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#dc2626', borderRadius:8, opacity: deleting ? 0.7 : 1 }}>
            {deleting ? <ActivityIndicator color="#fff" /> : <Typography className="text-white">Delete</Typography>}
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}
