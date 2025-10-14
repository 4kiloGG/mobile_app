import React, { useState, useCallback } from 'react';
import { View, ActivityIndicator, TouchableOpacity, TextInput } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import MarkdownEditor from '@/components/primitives/MarkdownEditor';
import { createForumPost, updateForumPost } from '@/services/forum/mutations';
import type { ForumPost } from '@/schemas/forum/post';
import { useAuth } from '@/contexts/AuthContext';

interface Props {
  initial?: Partial<ForumPost>;
  onSaved?: (post: ForumPost) => void;
}

export const ForumPostEditor: React.FC<Props> = ({ initial, onSaved }) => {
  const { token } = useAuth();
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
        className="mb-3 border border-gray-300 rounded-md px-3 py-2"
      />
      <TextInput
        value={category}
        onChangeText={setCategory}
        placeholder="Category"
        className="mb-3 border border-gray-300 rounded-md px-3 py-2"
      />
      <MarkdownEditor value={body} onChange={setBody} />
      {error && (
        <Typography variant="bodySmMuted" className="text-red-500 mb-2">
          {error}
        </Typography>
      )}
      <TouchableOpacity
        disabled={!canSave || saving}
        onPress={submit}
        className={`px-4 py-2 rounded-md ${canSave ? 'bg-primary' : 'bg-gray-400'}`}
      >
        <Typography className="text-white" variant="bodySm">
          {saving ? 'Saving...' : isNew ? 'Create Post' : 'Save Changes'}
        </Typography>
      </TouchableOpacity>
      {saving && <ActivityIndicator className="mt-2" />}
    </View>
  );
};

export default ForumPostEditor;