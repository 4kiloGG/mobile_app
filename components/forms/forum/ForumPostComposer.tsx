import React, { useState, useCallback } from 'react';
import { View, TextInput, ScrollView } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Button from '@/components/primitives/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { createForumPost } from '@/services/forum/mutations';
import type { ForumPost } from '@/schemas/forum/post';
import MarkdownEditor from '@/components/primitives/MarkdownEditor';

interface Props {
  onCreated?: (post: ForumPost) => void;
  category?: string;
  tags?: string[];
}

export const ForumPostComposer: React.FC<Props> = ({ onCreated, category: propCategory, tags: propTags }) => {
  const { token, isAuthenticated } = useAuth();
  const { colors } = useThemeTokens();
  const inputStyle = {
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.surface,
    color: colors.charcoal,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  };
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState(propCategory || 'general');
  const [tags, setTags] = useState<string[]>(propTags || []);

  const canSave = !!isAuthenticated && title.trim().length > 0 && body.trim().length > 0;

  const onSubmit = useCallback(async () => {
    if (!token || !canSave) return;
    setSaving(true); setError(null);
    try {
      const post = await createForumPost({
        title: title.trim(),
        body_markdown: body,
        category: propCategory || category,
        tags: propTags || tags,
      }, token);
      onCreated?.(post);
      setTitle(''); setBody(''); // reset
    } catch (e: any) { setError(e?.message || 'Create failed'); }
    finally { setSaving(false); }
  }, [token, canSave, title, body, category, propCategory, tags, propTags, onCreated]);

  return (
    <ScrollView contentContainerStyle={{ padding:16 }} keyboardShouldPersistTaps="handled">
      <Typography variant="headingSm" className="mb-4">New Discussion</Typography>
      <TextInput value={title} onChangeText={setTitle} placeholder="Title" style={inputStyle} placeholderTextColor={colors.textPlaceholder} />
      <MarkdownEditor value={body} onChange={setBody} placeholder="Details (markdown supported)" />
      {!propCategory && (
  <TextInput value={category} onChangeText={setCategory} placeholder="Category (general/spiritual/academic/help/course/resource)" style={inputStyle} placeholderTextColor={colors.textPlaceholder} />
      )}
      {error && <Typography variant="bodySmMuted" className="text-red-500 mb-2">{error}</Typography>}
      <Button title="Post" onPress={onSubmit} loading={saving} disabled={!canSave || saving} />
    </ScrollView>
  );
};
