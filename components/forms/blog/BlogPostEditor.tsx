import React, { useState, useCallback } from 'react';
import { View, TextInput, ScrollView, ActivityIndicator, TouchableOpacity } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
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
      <TextInput value={title} onChangeText={setTitle} placeholder="Title" className="mb-3 border border-gray-300 rounded-md px-3 py-2" />
      <TextInput value={summary} onChangeText={setSummary} placeholder="Summary (optional)" className="mb-3 border border-gray-300 rounded-md px-3 py-2" />
  <MarkdownEditor value={body} onChange={setBody} minHeight={200} />
      {error && <Typography variant="bodySmMuted" className="text-red-500 mb-2">{error}</Typography>}
      <View className="flex-row items-center">
        <TouchableOpacity disabled={!canSave || saving} onPress={onSubmit} className={`px-4 py-2 rounded-md ${canSave ? 'bg-primary' : 'bg-gray-400'}`}> 
          <Typography className="text-white">{mode === 'create' ? 'Create' : 'Save'}</Typography>
        </TouchableOpacity>
        {saving && <ActivityIndicator className="ml-3" />}
      </View>
    </ScrollView>
  );
};
