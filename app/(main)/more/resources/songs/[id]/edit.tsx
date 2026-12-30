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

import { LoadError } from '@/components/composite/LoadError';
import { Button } from '@/components/primitives/Button';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { contentKeys } from '@/services/cache/keys-content';
import { deleteResource, getResource, updateResource } from '@/services/resources';

export default function SongsEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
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
      setMediaUrl(r.media_url || '');
      setLyrics(r.lyrics_text || '');
    } catch (e: any) {
      setLoadError(e?.message || 'Failed to load chant.');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  const onSave = async () => {
    if (!isAdmin || !id) return;
    if (!title.trim() || !mediaUrl.trim() || !lyrics.trim()) {
      Alert.alert('Validation', 'All fields are required');
      return;
    }
    try {
      setSaving(true);
      await updateResource(
        String(id),
        { title: title.trim(), media_url: mediaUrl.trim(), lyrics_text: lyrics },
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

  const { confirmDelete, deleting } = useConfirmDelete({
    title: 'Delete Resource',
    message: 'Are you sure you want to delete this resource?',
    remove: () => deleteResource(String(id), token || undefined),
    listKey: contentKeys.library.lists(),
    onDeleted: () => router.replace('/(main)/more/resources/songs' as any),
  });

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ProfessionalHeader
        title="Edit Orthodox Chant"
        subtitle="Update media link or lyrics"
        icon="musical-notes-outline"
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
              accessibilityLabel="Chant title"
              placeholder="Title"
              placeholderTextColor={colors.textPlaceholder}
              value={title}
              onChangeText={setTitle}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Media URL"
              placeholder="Media URL (YouTube, etc.)"
              placeholderTextColor={colors.textPlaceholder}
              value={mediaUrl}
              onChangeText={setMediaUrl}
              autoCapitalize="none"
              autoCorrect={false}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Lyrics"
              placeholder="Lyrics"
              placeholderTextColor={colors.textPlaceholder}
              value={lyrics}
              onChangeText={setLyrics}
              multiline
              style={[inputStyle, { minHeight: 140, textAlignVertical: 'top' }]}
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
