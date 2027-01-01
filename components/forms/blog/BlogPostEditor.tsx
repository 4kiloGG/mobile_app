import React, { useState, useCallback } from 'react';
import { View, TextInput, ScrollView } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Button from '@/components/primitives/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { createBlogPost, updateBlogPost } from '@/services/blog/admin';
import type { BlogPost } from '@/schemas/blog/post';
import MarkdownEditor from '@/components/primitives/MarkdownEditor';

interface Props {
  initial?: Partial<BlogPost>;
  onSaved?: (post: BlogPost) => void;
  mode?: 'create' | 'edit';
}

export const BlogPostEditor: React.FC<Props> = ({ initial, onSaved, mode = 'create' }) => {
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
  const [title, setTitle] = useState(initial?.title || '');
  const [summary, setSummary] = useState(initial?.summary || '');
  const [body, setBody] = useState(initial?.body_markdown || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canSave = title.trim().length > 0 && body.trim().length > 0;

  const onSubmit = useCallback(async () => {
    if (!token || !canSave) return;
    setSaving(true); setError(null);
    try {
      let post: BlogPost;
      if (mode === 'create' || !initial?.id) {
        post = await createBlogPost({ title: title.trim(), summary: summary.trim() || undefined, body_markdown: body, status: 'draft' }, token);
      } else {
        post = await updateBlogPost(initial.id, { title: title.trim(), summary: summary.trim() || undefined, body_markdown: body }, token);
      }
      onSaved?.(post);
    } catch (e: any) {
      setError(e?.message || 'Save failed');
    } finally { setSaving(false); }
  }, [token, canSave, mode, initial?.id, title, summary, body, onSaved]);

  return (
    <ScrollView contentContainerStyle={{ padding:16 }} keyboardShouldPersistTaps="handled">
      <Typography variant="headingSm" className="mb-4">{mode === 'create' ? 'New Blog Post' : 'Edit Blog Post'}</Typography>
      <TextInput value={title} onChangeText={setTitle} placeholder="Title" style={inputStyle} placeholderTextColor={colors.textPlaceholder} />
      <TextInput value={summary} onChangeText={setSummary} placeholder="Summary (optional)" style={inputStyle} placeholderTextColor={colors.textPlaceholder} />
  <MarkdownEditor value={body} onChange={setBody} minHeight={200} />
      {error && <Typography variant="bodySmMuted" className="text-red-500 mb-2">{error}</Typography>}
      <Button title={mode === 'create' ? 'Create' : 'Save'} onPress={onSubmit} loading={saving} disabled={!canSave || saving} />
    </ScrollView>
  );
};
