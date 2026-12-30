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

import { Button } from '@/components/primitives/Button';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { contentKeys } from '@/services/cache/keys-content';
import { createResource } from '@/services/resources';

export default function SongsNewScreen() {
  const { isAdmin, token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [lyrics, setLyrics] = useState('');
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

  const onSave = async () => {
    if (!isAdmin) return;
    if (!title.trim()) {
      Alert.alert('Validation', 'Title is required');
      return;
    }
    if (!mediaUrl.trim() || !lyrics.trim()) {
      Alert.alert('Validation', 'Media URL and Lyrics are required');
      return;
    }
    try {
      setSaving(true);
      await createResource(
        { type: 'song', title: title.trim(), media_url: mediaUrl.trim(), lyrics_text: lyrics },
        token || undefined,
      );
      void client.invalidateQueries({ queryKey: contentKeys.library.lists() });
      router.back();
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
        title="New Orthodox Chant"
        subtitle="Add YouTube or audio link with lyrics"
        icon="musical-notes-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 72 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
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
        {isAdmin ? (
          <View style={{ marginTop: 4 }}>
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
