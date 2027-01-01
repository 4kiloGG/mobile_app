import React, { useState, useCallback } from 'react';
import { View, TextInput } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import MarkdownEditor from '@/components/primitives/MarkdownEditor';
import { createForumPost, updateForumPost } from '@/services/forum/mutations';
import type { ForumPost } from '@/schemas/forum/post';
import Button from '@/components/primitives/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface Props {
  initial?: Partial<ForumPost>;
  onSaved?: (post: ForumPost) => void;
}

export const ForumPostEditor: React.FC<Props> = ({ initial, onSaved }) => {
  const { token } = useAuth();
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
  const isNew = !initial?.id;
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? 'general');
  const [body, setBody] = useState(initial?.body_markdown ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = title.trim().length > 0 && body.trim().length > 0;

  const submit = useCallback(async () => {
    if (!token || !canSave) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: title.trim(),
        body_markdown: body,
        category: category.trim() || 'general',
        images: initial?.images ?? [],
        tags: initial?.tags ?? [],
      };
      const result = isNew
        ? await createForumPost(payload, token)
        : await updateForumPost(String(initial?.id), payload, token);
      onSaved?.(result);
    } catch (e: any) {
      setError(e?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  }, [token, canSave, title, body, category, initial?.images, initial?.tags, initial?.id, isNew, onSaved]);

  return (
    <View>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder="Title"
        style={inputStyle} placeholderTextColor={colors.textPlaceholder}
      />
      <TextInput
        value={category}
        onChangeText={setCategory}
        placeholder="Category"
        style={inputStyle} placeholderTextColor={colors.textPlaceholder}
      />
      <MarkdownEditor value={body} onChange={setBody} />
      {error && (
        <Typography variant="bodySmMuted" className="text-red-500 mb-2">
          {error}
        </Typography>
      )}
      <Button
        title={isNew ? 'Create Post' : 'Save Changes'}
        onPress={submit}
        loading={saving}
        disabled={!canSave || saving}
      />
    </View>
  );
};

export default ForumPostEditor;
