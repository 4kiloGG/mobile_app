import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';

import { Button } from '@/components/primitives/Button';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { contentKeys } from '@/services/cache/keys-content';
import { createResource, uploadResourceAsset } from '@/services/resources';

export default function SpiritualNewScreen() {
  const { isAdmin, token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [year, setYear] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<Array<{ uri: string; name?: string; mimeType?: string }>>([]);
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

  const pickFiles = async () => {
    if (!isAdmin) return;
    const res = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: true,
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/*',
      ],
    });
    if (res.canceled) return;
    const picked = (res.assets || []).map(a => ({ uri: a.uri, name: a.name, mimeType: a.mimeType }));
    setFiles(prev => [...prev, ...picked]);
  };

  const onSave = async () => {
    if (!isAdmin) return;
    if (!title.trim()) {
      Alert.alert('Validation', 'Title is required');
      return;
    }
    try {
      setSaving(true);
      const created = await createResource(
        {
          type: 'spiritual_book',
          title: title.trim(),
          author: author || undefined,
          year: year ? Number(year) : undefined,
          description: description || undefined,
        },
        token || undefined,
      );
      const resourceId = created?.id || created?.resource_id || created?.data?.id;
      if (resourceId && files.length > 0) {
        for (const f of files) {
          const ext = (f.name || '').toLowerCase();
          const kind: 'pdf' | 'doc' | 'image' = ext.endsWith('.pdf')
            ? 'pdf'
            : ext.endsWith('.doc') || ext.endsWith('.docx')
              ? 'doc'
              : 'image';
          await uploadResourceAsset(
            String(resourceId),
            kind,
            { uri: f.uri, name: f.name, type: f.mimeType },
            token || undefined,
          );
        }
      }
      Alert.alert('Created', files.length ? 'Resource created and files uploaded.' : 'Resource created.');
      void client.invalidateQueries({ queryKey: contentKeys.library.lists() });
      router.replace({ pathname: '/(main)/more/resources/spiritual' } as any);
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to create');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="New Spiritual Book"
        subtitle="Spiritual books & fellowship documents"
        icon="book-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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
        {isAdmin ? (
          <View style={{ gap: 10, marginTop: 4 }}>
            <Button
              title={files.length ? `Add more files (${files.length} selected)` : 'Select files to upload (optional)'}
              variant="outline"
              onPress={pickFiles}
            />
            {files.length > 0 ? (
              <View style={{ gap: 4 }}>
                {files.map((f, i) => (
                  <Typography key={i} variant="bodySmMuted">
                    • {f.name || f.uri.split('/').pop()}
                  </Typography>
                ))}
              </View>
            ) : null}
            <Button
              title={saving ? 'Saving…' : 'Save'}
              variant="solid"
              loading={saving}
              disabled={saving}
              onPress={onSave}
            />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
