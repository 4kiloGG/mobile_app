import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getCourseDetail, updateCourse } from '@/services/courses';

export default function AdminCourseSettings() {
  const { colors, spacing } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const det = await getCourseDetail(courseId, token);
      setTitle(det.course.title);
      setDescription(det.course.description || '');
      setCoverUrl(det.course.cover_image_url || null);
      setLoaded(true);
    } catch (e: any) {
      setLoadError(e?.message || 'Failed to load course settings.');
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSave = async () => {
    if (!token || !courseId) return;
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      Alert.alert('Title required', 'Please enter a course title.');
      return;
    }
    setSaving(true);
    try {
      await updateCourse(token, courseId, {
        title: trimmedTitle,
        description: description.trim() || undefined,
        cover_image_url: coverUrl || undefined,
      });
      Alert.alert('Saved', 'Course settings updated.');
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Failed to save course settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Typography variant="headingSm" style={{ color: colors.charcoal }}>
          Settings
        </Typography>

        {loading && !loaded ? (
          <ListSkeleton count={2} />
        ) : loadError && !loaded ? (
          <LoadError message={loadError} onRetry={() => void load()} />
        ) : (
          <>
            {coverUrl ? (
              <Image
                source={{ uri: coverUrl }}
                accessibilityLabel="Course cover image"
                style={{ width: '100%', height: 140, borderRadius: 10 }}
              />
            ) : null}

            <TextInput
              accessibilityLabel="Course title"
              placeholder="Title"
              value={title}
              onChangeText={setTitle}
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: colors.surface,
                color: colors.charcoal,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
                padding: 10,
                borderRadius: 8,
              }}
            />

            <TextInput
              accessibilityLabel="Course description"
              placeholder="Description"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: colors.surface,
                color: colors.charcoal,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
                padding: 10,
                borderRadius: 8,
                minHeight: 88,
                textAlignVertical: 'top',
              }}
            />

            <Button
              title={saving ? 'Saving…' : 'Save'}
              disabled={saving}
              loading={saving}
              onPress={() => void handleSave()}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
