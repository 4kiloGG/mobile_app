import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Slider } from '@miblanchard/react-native-slider';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import RecordingCommentsSection from '@/components/composite/recording/RecordingCommentsSection';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useRecording } from '@/hooks/useRecordings';
import { getAudioState } from '@/utils/AudioCache';
import { getCurrentAudioUrl, getCurrentSound, pauseAudio, playAudio, resumeAudio } from '@/utils/AudioManager';
import { formatCourseContentError } from '@/utils/course-errors';

function formatTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function formatSessionDate(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

export default function RecordingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const { data: recording, error, isLoading, refetch } = useRecording(id ?? '');
  const audioUrl = recording?.audio_url;
  const backHandler = typeof router?.back === 'function' ? () => router.back() : undefined;

  const loadedSound = useCallback(
    () => (audioUrl && getCurrentAudioUrl() === audioUrl ? getCurrentSound() : null),
    [audioUrl],
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    const poll = async () => {
      const sound = loadedSound();
      if (sound) {
        const status = await sound.getStatusAsync();
        if (status.isLoaded) {
          setPosition(status.positionMillis);
          setDuration(status.durationMillis || 0);
          setIsPlaying(status.isPlaying);
        }
      }
    };
    if (isPlaying && !isSeeking) {
      interval = setInterval(poll, 500);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, isSeeking, loadedSound]);

  useEffect(() => {
    if (!audioUrl) return;
    let mounted = true;
    async function restore(url: string) {
      const cached = await getAudioState(url);
      if (!mounted) return;
      setPosition(cached?.position ?? 0);
      setPlaybackRate(cached?.speed ?? 1.0);
      setIsPlaying(false);

      const sound = loadedSound();
      if (!sound) return;
      const status = await sound.getStatusAsync();
      if (mounted && status.isLoaded) {
        setPosition(status.positionMillis);
        setDuration(status.durationMillis || 0);
        setIsPlaying(status.isPlaying);
        setPlaybackRate(status.rate || 1.0);
      }
    }
    void restore(audioUrl);
    return () => {
      mounted = false;
    };
  }, [audioUrl, loadedSound]);

  function onPlaybackUpdate(status: any) {
    if (!status.isLoaded) return;
    if (status.positionMillis) setPosition(status.positionMillis);
    if (status.durationMillis) setDuration(status.durationMillis);
    setIsPlaying(status.isPlaying);
  }

  async function togglePlay() {
    if (!audioUrl) return;
    const sound = loadedSound();
    if (sound) {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) {
        if (status.isPlaying) {
          await pauseAudio();
          setIsPlaying(false);
        } else {
          await resumeAudio();
          setIsPlaying(true);
        }
      }
    } else {
      await playAudio(audioUrl, onPlaybackUpdate, playbackRate);
      setIsPlaying(true);
    }
  }

  async function seekTo(millis: number) {
    const sound = loadedSound();
    if (sound) {
      await sound.setPositionAsync(millis);
      setPosition(millis);
    }
  }

  async function skip(delta: number) {
    let target = position + delta;
    if (target < 0) target = 0;
    if (duration && target > duration) target = duration;
    await seekTo(target);
    setPosition(target);
  }

  async function cycleSpeed() {
    const speeds = [1.0, 1.25, 1.5, 2.0];
    const idx = speeds.indexOf(playbackRate);
    const next = speeds[(idx + 1) % speeds.length];
    setPlaybackRate(next);
    const sound = loadedSound();
    if (sound) {
      const status = await sound.getStatusAsync();
      if (status.isLoaded) await sound.setRateAsync(next, true);
    }
  }

  const sessionDate = formatSessionDate(recording?.session_date);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={recording?.title || 'Recording'}
        subtitle={sessionDate || 'Course audio recording'}
        icon="headset-outline"
        onBack={backHandler}
      />

      {isLoading ? (
        <View style={{ padding: spacing[4] }}>
          <ListSkeleton count={3} />
        </View>
      ) : error ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: spacing[4] }}>
          <LoadError
            message={formatCourseContentError(error, 'Failed to load the recording')}
            onRetry={() => void refetch()}
          />
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: spacing[4], gap: spacing[4], paddingBottom: 112 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {audioUrl ? (
            <Card padded style={{ gap: 12 }}>
              <Slider
                value={position}
                minimumValue={0}
                maximumValue={duration || 1}
                step={1000}
                onSlidingStart={() => setIsSeeking(true)}
                onSlidingComplete={val => {
                  setIsSeeking(false);
                  const newPos = Array.isArray(val) ? val[0] : val;
                  void seekTo(newPos);
                  setPosition(newPos);
                }}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.borderSubtle}
                thumbTintColor={colors.primary}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Typography
                  variant="bodyXs"
                  style={{ color: colors.textMuted, fontVariant: ['tabular-nums'] }}
                >
                  {formatTime(position)}
                </Typography>
                <Typography
                  variant="bodyXs"
                  style={{ color: colors.textMuted, fontVariant: ['tabular-nums'] }}
                >
                  {formatTime(duration)}
                </Typography>
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                <Button
                  title="-10s"
                  accessibilityLabel="Rewind 10 seconds"
                  variant="outline"
                  size="sm"
                  onPress={() => void skip(-10000)}
                />
                <Button
                  title={isPlaying ? 'Pause' : 'Play'}
                  accessibilityLabel={isPlaying ? 'Pause recording' : 'Play recording'}
                  size="sm"
                  leftIcon={
                    <Ionicons
                      name={isPlaying ? 'pause' : 'play'}
                      size={16}
                      color={colors.primaryContrast}
                    />
                  }
                  onPress={() => void togglePlay()}
                />
                <Button
                  title="+10s"
                  accessibilityLabel="Forward 10 seconds"
                  variant="outline"
                  size="sm"
                  onPress={() => void skip(10000)}
                />
                <Button
                  title={`${playbackRate}x`}
                  accessibilityLabel={`Playback speed ${playbackRate}x`}
                  variant="outline"
                  size="sm"
                  onPress={() => void cycleSpeed()}
                />
              </View>
            </Card>
          ) : (
            <EmptyState
              compact
              icon="musical-notes-outline"
              title="No Audio Available"
              description="This recording does not have an audio file attached yet."
            />
          )}

          {recording ? <RecordingCommentsSection recordingId={recording.id} /> : null}
        </ScrollView>
      )}
    </View>
  );
}
