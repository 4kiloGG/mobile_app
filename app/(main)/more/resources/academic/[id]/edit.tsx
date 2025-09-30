import React, { useEffect, useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { getResource, updateResource, uploadResourceAsset } from '@/services/resources';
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
      await updateResource(String(id), {
        title: title.trim(),
        author: author || undefined,
        year: year ? Number(year) : undefined,
        description: description || undefined
      }, token || undefined);
      router.back();
    } catch (e: any) { Alert.alert('Error', e?.message || 'Failed to update'); }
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
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Failed to upload');
    } finally {
      setUploading(false);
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
        <Pressable onPress={onSave} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8 }}>
          <Typography className="text-white">Save</Typography>
        </Pressable>
        {isAdmin ? (
          <Pressable onPress={pickAndUpload} style={{ paddingVertical:12, alignItems:'center', backgroundColor: colors.surface || '#fff', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB' }}>
            {uploading ? <ActivityIndicator color={colors.forest || '#111'} /> : <Typography>Upload file</Typography>}
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}
