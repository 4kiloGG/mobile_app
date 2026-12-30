import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { getCourseResources } from '@/services/courses';
import { createCourseRecording, listCourseRecordings } from '@/services/courses/recordings';
import { queryKeys } from '@/services/cache/queryClient';
import type { CourseRecording } from '@/schemas/courses';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { errorMessage } from '@/utils/error-message';

export default function AdminCourseResources() {
  const { colors } = useThemeTokens();
  const { token, isAdmin } = useAuth();
  const { courseId } = useAdminCourse();
  const queryClient = useQueryClient();
  const [resources, setResources] = useState<any[]>([]);
  const [recordings, setRecordings] = useState<CourseRecording[]>([]);
  const [loading, setLoading] = useState(false);

  const [showAddRecording, setShowAddRecording] = useState(false);
  const [title, setTitle] = useState('');
  const [audioUrl, setAudioUrl] = useState('');
  const [sessionDate, setSessionDate] = useState('');
  const [durationSec, setDurationSec] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token || !courseId) return;
    (async () => {
      setLoading(true);
      try {
        const [resourceList, recordingList] = await Promise.all([
          getCourseResources(token, courseId),
          listCourseRecordings(token, courseId),
        ]);
        setResources(resourceList.items || []);
        setRecordings(recordingList || []);
      } catch (err) {
        Alert.alert('Error', errorMessage(err, 'Failed to load course resources.'));
      } finally {
        setLoading(false);
      }
    })();
  }, [token, courseId]);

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
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18 }}>Recordings</Text>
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

      {loading ? <ActivityIndicator /> : null}
      {!loading && recordings.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No recordings yet.</Text>
      ) : null}
      {recordings.map(rec => {
        const formattedDate = rec.session_date instanceof Date
          ? rec.session_date.toISOString().slice(0, 10)
          : rec.session_date || null;
        return (
          <Card key={rec.id} padded style={{ borderWidth: 1, borderColor: colors.borderSubtle }}>
            <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{rec.title}</Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {[
                formattedDate,
                rec.duration_sec != null ? `${rec.duration_sec}s` : null,
              ].filter(Boolean).join(' · ') || rec.audio_url}
            </Text>
          </Card>
        );
      })}

      <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 18, marginTop: 8 }}>Resources</Text>
      {!loading && resources.length === 0 ? (
        <Text style={{ color: colors.textMuted }}>No resources yet.</Text>
      ) : null}
      {resources.map(r => (
        <Card key={r.id} padded style={{ borderWidth: 1, borderColor: colors.borderSubtle }}>
          <Text style={{ color: colors.charcoal, fontWeight: '600' }}>{r.title}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{r.resource_type}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}
