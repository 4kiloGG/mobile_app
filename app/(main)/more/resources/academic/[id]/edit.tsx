import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';

import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { contentKeys } from '@/services/cache/keys-content';
import {
  deleteResource,
  getResource,
  updateResource,
  uploadResourceAsset,
} from '@/services/resources';

export default function AcademicEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: 10,
    padding: 12,
    backgroundColor: colors.surface,
    color: colors.charcoal,
  };

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const r = await getResource(String(id), token || undefined);
      setTitle(r.title || '');
      setAuthor(r.author || '');
      setYear(r.year ? String(r.year) : '');
      setDescription(r.description || '');
    } catch (e: any) {
      setLoadError(e?.message || 'Failed to load resource.');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSave = async () => {
    if (!isAdmin || !id) return;
    if (!title.trim()) {
      Alert.alert('Validation', 'Title is required');
      return;
    }
    try {
      setSaving(true);
      await updateResource(
        String(id),
        {
          title: title.trim(),
          author: author || undefined,
          year: year ? Number(year) : undefined,
          description: description || undefined,
        },
        token || undefined,
      );
      void client.invalidateQueries({ queryKey: contentKeys.library.all });
      router.back();
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  const pickAndUpload = async () => {
    if (!isAdmin || !id) return;
    const res = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/*',
      ],
    });
    if (res.canceled || !res.assets?.length) return;
    const file = res.assets[0];
    const ext = (file.name || '').toLowerCase();
    const kind: 'pdf' | 'doc' | 'image' = ext.endsWith('.pdf')
      ? 'pdf'
      : ext.endsWith('.doc') || ext.endsWith('.docx')
        ? 'doc'
        : 'image';
    try {
      setUploading(true);
      await uploadResourceAsset(
        String(id),
        kind,
        { uri: file.uri, name: file.name, type: file.mimeType },
        token || undefined,
      );
      Alert.alert('Uploaded', 'File uploaded successfully.');
      void client.invalidateQueries({ queryKey: contentKeys.library.all });
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Failed to upload');
    } finally {
      setUploading(false);
    }
  };

  const { confirmDelete, deleting } = useConfirmDelete({
    title: 'Delete Resource',
    message: 'Are you sure you want to delete this resource?',
    remove: () => deleteResource(String(id), token || undefined),
    listKey: contentKeys.library.lists(),
    onDeleted: () => router.replace('/(main)/more/resources/academic' as any),
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Edit Academic Resource"
        subtitle="Update details or attach files"
        icon="school-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <ListSkeleton count={3} />
        ) : loadError ? (
          <LoadError message={loadError} onRetry={() => void load()} />
        ) : (
          <View style={{ gap: 12 }}>
            <TextInput
              accessibilityLabel="Resource title"
              placeholder="Title"
              placeholderTextColor={colors.textPlaceholder}
              value={title}
              onChangeText={setTitle}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Author"
              placeholder="Author"
              placeholderTextColor={colors.textPlaceholder}
              value={author}
              onChangeText={setAuthor}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Year"
              placeholder="Year"
              placeholderTextColor={colors.textPlaceholder}
              value={year}
              onChangeText={setYear}
              keyboardType="numeric"
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Description"
              placeholder="Description"
              placeholderTextColor={colors.textPlaceholder}
              value={description}
              onChangeText={setDescription}
              multiline
              style={[inputStyle, { minHeight: 100, textAlignVertical: 'top' }]}
            />
            <Button
              title={saving ? 'Saving…' : 'Save'}
              variant="solid"
              loading={saving}
              disabled={saving}
              onPress={onSave}
            />
            {isAdmin ? (
              <Button
                title={uploading ? 'Uploading…' : 'Upload file'}
                variant="outline"
                loading={uploading}
                disabled={uploading}
                onPress={pickAndUpload}
              />
            ) : null}
            {isAdmin ? (
              <Button
                title={deleting ? 'Deleting…' : 'Delete'}
                variant="danger"
                loading={deleting}
                disabled={deleting}
                onPress={confirmDelete}
              />
            ) : null}
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
