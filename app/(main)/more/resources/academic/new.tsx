import React, { useState } from 'react';
import { ScrollView, View, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { contentKeys } from '@/services/cache/keys-content';
import { createResource, uploadResourceAsset } from '@/services/resources';
import * as DocumentPicker from 'expo-document-picker';

export default function AcademicNewScreen() {
  const { isAdmin, token } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<Array<{ uri: string; name?: string; mimeType?: string }>>([]);
  const [saving, setSaving] = useState(false);

  const pickFiles = async () => {
    if (!isAdmin) return;
    const res = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true, multiple: true, type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/*'] });
    if (res.canceled) return;
    const picked = (res.assets || []).map(a => ({ uri: a.uri, name: a.name, mimeType: a.mimeType }));
    setFiles(prev => [...prev, ...picked]);
  };

  const onSave = async () => {
    if (!isAdmin) return;
    if (!title.trim()) { Alert.alert('Validation', 'Title is required'); return; }
    try {
      setSaving(true);
      const created = await createResource({ type: 'academic', title: title.trim(), author: author || undefined, year: year ? Number(year) : undefined, description: description || undefined }, token || undefined);
      const resourceId = created?.id || created?.resource_id || created?.data?.id; // tolerate variants
      if (resourceId && files.length > 0) {
        for (const f of files) {
          const ext = (f.name || '').toLowerCase();
          const kind: 'pdf' | 'doc' | 'image' = ext.endsWith('.pdf') ? 'pdf' : (ext.endsWith('.doc') || ext.endsWith('.docx')) ? 'doc' : 'image';
          await uploadResourceAsset(String(resourceId), kind, { uri: f.uri, name: f.name, type: f.mimeType }, token || undefined);
        }
      }
      Alert.alert('Created', files.length ? 'Resource created and files uploaded.' : 'Resource created.');
      void client.invalidateQueries({ queryKey: contentKeys.library.lists() });
      router.replace({pathname: '/(main)/more/resources/academic'} as any);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create');
    } finally { setSaving(false); }
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">New Academic Resource</Typography>
      <View style={{ gap: 12 }}>
  <TextInput placeholder="Title" placeholderTextColor={colors.textPlaceholder} value={title} onChangeText={setTitle} style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
  <TextInput placeholder="Author" placeholderTextColor={colors.textPlaceholder} value={author} onChangeText={setAuthor} style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
  <TextInput placeholder="Year" placeholderTextColor={colors.textPlaceholder} value={year} onChangeText={setYear} keyboardType="numeric" style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
  <TextInput placeholder="Description" placeholderTextColor={colors.textPlaceholder} value={description} onChangeText={setDescription} multiline style={{ borderWidth:1, borderColor: colors.borderSubtle || '#E5E7EB', borderRadius:8, padding:12, minHeight:100, backgroundColor: colors.surface || '#fff', color: colors.charcoal || '#111' }} />
        {isAdmin ? (
          <>
            <Pressable onPress={pickFiles} style={{ paddingVertical:12, alignItems:'center', borderRadius:8, borderWidth:1, borderColor: colors.forest || '#E5E7EB', backgroundColor: colors.surface || '#fff' }}>
              <Typography>{files.length ? `Add more files (${files.length} selected)` : 'Select files to upload (optional)'}</Typography>
            </Pressable>
            {files.length > 0 && (
              <View style={{ marginBottom: 8 }}>
                {files.map((f, i) => (
                  <Typography key={i} variant="bodySmMuted">• {f.name || f.uri.split('/').pop()}</Typography>
                ))}
              </View>
            )}
            <Pressable onPress={onSave} disabled={saving} style={{ paddingVertical:12, alignItems:'center', backgroundColor: '#2563eb', borderRadius:8, opacity: saving ? 0.7 : 1 }}>
              {saving ? <ActivityIndicator color="#fff" /> : <Typography className="text-white">Save</Typography>}
            </Pressable>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}
