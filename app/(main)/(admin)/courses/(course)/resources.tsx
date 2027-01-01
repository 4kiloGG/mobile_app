import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { CourseRecording } from '@/schemas/courses';
import { queryKeys } from '@/services/cache/queryClient';
import { getCourseResources } from '@/services/courses';
import { createCourseRecording, listCourseRecordings } from '@/services/courses/recordings';
import { errorMessage } from '@/utils/error-message';

export default function AdminCourseResources() {
  const { colors, spacing } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { courseId } = useAdminCourse();
  const queryClient = useQueryClient();
  const [resources, setResources] = useState<any[]>([]);
  const [recordings, setRecordings] = useState<CourseRecording[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showAddRecording, setShowAddRecording] = useState(false);
  const [title, setTitle] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const horizontalPad = spacing?.[4] ?? 16;

  const load = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const [resourceList, recordingList] = await Promise.all([
        getCourseResources(token, courseId),
        listCourseRecordings(token, courseId),
      ]);
      setResources(resourceList.items || []);
      setRecordings(recordingList || []);
      setLoaded(true);
    } catch (err) {
      setError(errorMessage(err, 'Failed to load course resources.'));
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  useEffect(() => {
    void load();
  }, [load]);

  const inputStyle = {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    color: colors.charcoal,
  };

  const handleCreateRecording = async () => {
    if (!token || !courseId || saving) return;
    const trimmedTitle = title.trim();
    const trimmedAudioUrl = audioUrl.trim();
    if (!trimmedTitle || !trimmedAudioUrl) {
      Alert.alert('Validation', 'Title and audio URL are required.');
      return;
    }
    const parsedDuration = durationSec.trim() ? Number(durationSec.trim()) : null;
    if (parsedDuration !== null && (!Number.isInteger(parsedDuration) || parsedDuration < 0)) {
      Alert.alert('Validation', 'Duration must be a non-negative integer (seconds).');
      return;
    }
    const trimmedDate = sessionDate.trim() || null;
    if (trimmedDate && !/^\d{4}-\d{2}-\d{2}$/.test(trimmedDate)) {
      Alert.alert('Validation', 'Session date must use YYYY-MM-DD format.');
      return;
    }

    setSaving(true);
    try {
      const created = await createCourseRecording(token, courseId, {
        title: trimmedTitle,
        audio_url: trimmedAudioUrl,
        session_date: trimmedDate,
        cover_image_url: coverImageUrl.trim() || null,
        duration_sec: parsedDuration,
      });
      setRecordings(prev => [created, ...prev]);
      void queryClient.invalidateQueries({ queryKey: queryKeys.courses.recordings(courseId) });
      setTitle('');
      setAudioUrl('');
      setSessionDate('');
      setDurationSec('');
      setCoverImageUrl('');
      setShowAddRecording(false);
    } catch (err) {
      Alert.alert('Error', errorMessage(err, 'Failed to create recording.'));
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
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => void load()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Typography variant="headingSm" style={{ color: colors.charcoal }}>
            Recordings
          </Typography>
          {isAdmin ? (
            <Button
              title={showAddRecording ? 'Cancel' : '+ Add Recording'}
              variant="outline"
              disabled={saving}
              onPress={() => setShowAddRecording(prev => !prev)}
            />
          ) : null}
        </View>

        {isAdmin && showAddRecording ? (
          <Card padded style={{ gap: 8, borderWidth: 1, borderColor: colors.borderSubtle }}>
            <TextInput
              accessibilityLabel="Recording title"
              placeholder="Recording title"
              value={title}
              onChangeText={setTitle}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Recording audio URL"
              placeholder="Audio URL (https://...)"
              value={audioUrl}
              onChangeText={setAudioUrl}
              autoCapitalize="none"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Recording session date"
              placeholder="Session date (YYYY-MM-DD, optional)"
              value={sessionDate}
              onChangeText={setSessionDate}
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Recording duration seconds"
              placeholder="Duration in seconds (optional)"
              value={durationSec}
              onChangeText={setDurationSec}
              keyboardType="number-pad"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <TextInput
              accessibilityLabel="Recording cover image URL"
              placeholder="Cover image URL (optional)"
              value={coverImageUrl}
              onChangeText={setCoverImageUrl}
              autoCapitalize="none"
              placeholderTextColor={colors.textMuted}
              style={inputStyle}
            />
            <Button
              title={saving ? 'Saving…' : 'Save Recording'}
              disabled={saving}
              onPress={() => void handleCreateRecording()}
            />
          </Card>
        ) : null}

        {loading && !loaded ? (
          <ListSkeleton count={2} />
        ) : error && !loaded ? (
          <LoadError message={error} onRetry={() => void load()} />
        ) : (
          <>
            {recordings.length === 0 ? (
              <EmptyState
                icon="musical-notes-outline"
                title="No recordings yet"
                description="No recordings yet."
              />
            ) : (
              recordings.map(rec => {
                const formattedDate =
                  rec.session_date instanceof Date
                    ? rec.session_date.toISOString().slice(0, 10)
                    : rec.session_date || null;
                return (
                  <Card key={rec.id} padded style={{ borderWidth: 1, borderColor: colors.borderSubtle, gap: 4 }}>
                    <Typography variant="body" style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                      {rec.title}
                    </Typography>
                    <Typography variant="bodySmMuted">
                      {[formattedDate, rec.duration_sec != null ? `${rec.duration_sec}s` : null]
                        .filter(Boolean)
                        .join(' · ') || rec.audio_url}
                    </Typography>
                  </Card>
                );
              })
            )}

            <Typography variant="headingSm" style={{ color: colors.charcoal, marginTop: 8 }}>
              Resources
            </Typography>
            {resources.length === 0 ? (
              <EmptyState
                icon="folder-open-outline"
                title="No resources yet"
                description="No resources yet."
              />
            ) : (
              resources.map(r => (
                <Card key={r.id} padded style={{ borderWidth: 1, borderColor: colors.borderSubtle, gap: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <Typography
                      variant="body"
                      style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold', flex: 1 }}
                    >
                      {r.title}
                    </Typography>
                    <StatusBadge label={String(r.resource_type || 'other')} tone="info" />
                  </View>
                </Card>
              ))
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
