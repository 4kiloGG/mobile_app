import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View, Text, ActivityIndicator } from 'react-native';
import { useRecording } from '@/hooks/useRecordings';
import { useThemeTokens } from '@/contexts/ThemeContext';

import { playAudio, pauseAudio, resumeAudio, getCurrentSound, getCurrentAudioUrl } from '@/utils/AudioManager';
import { getAudioState } from '@/utils/AudioCache';
import Button from '@/components/primitives/Button';
import { Slider } from '@miblanchard/react-native-slider';
import RecordingCommentsSection from '@/components/composite/recording/RecordingCommentsSection';
import { formatCourseContentError } from '@/utils/course-errors';

export default function RecordingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useThemeTokens();
  const { data: recording, error, isLoading } = useRecording(id ?? '');
  const audioUrl = recording?.audio_url;

  /** The loaded sound, unless it belongs to another recording. */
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
    let interval: number | null = null;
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
      interval = setInterval(poll, 500) as unknown as number;
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, isSeeking, loadedSound]);

  useEffect(() => {
    if (!audioUrl) return;
    let mounted = true;
    async function restore(url: string) {
      // The saved state shows at once; a player already running this recording then corrects it.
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
    return () => { mounted = false; };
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
          setIsPlaying(false); // update button immediately
        } else {
          await resumeAudio();
          setIsPlaying(true); // update button immediately
        }
      }
    } else {
      await playAudio(audioUrl, onPlaybackUpdate, playbackRate);
      setIsPlaying(true); // update button immediately
    }
  }

  async function seekTo(millis: number) {
    const sound = loadedSound();
    if (sound) {
      await sound.setPositionAsync(millis);
      setPosition(millis); // update position immediately
    }
  }

  async function skip(delta: number) {
    // Move 10 seconds forward/backward from current position, clamp to [0, duration]
    let target = position + delta;
    if (target < 0) target = 0;
    if (duration && target > duration) target = duration;
    await seekTo(target);
    setPosition(target); // update position immediately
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

  function format(ms: number) {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2,'0')}`;
  }

  if (isLoading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>{formatCourseContentError(error, 'Failed to load the recording')}</Text></View>;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ padding:16 }} keyboardShouldPersistTaps="handled">
      <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>Recording</Text>
      {audioUrl ? (
        <View style={{ marginVertical:16 }}>
          <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom:8 }}>{recording.title}</Text>
          <View style={{ backgroundColor: colors.surface, padding:12, borderRadius:12 }}>
            <Slider
              value={position}
              minimumValue={0}
              maximumValue={duration || 1}
              step={1000}
              onSlidingStart={() => setIsSeeking(true)}
              onSlidingComplete={val => {
                setIsSeeking(false);
                const newPos = Array.isArray(val) ? val[0] : val;
                seekTo(newPos);
                setPosition(newPos); // update position immediately
              }}
              minimumTrackTintColor={colors.primary}
              maximumTrackTintColor={colors.borderSubtle}
              thumbTintColor={colors.primary}
            />
            <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop:4 }}>
              <Text style={{ color: colors.textMuted, fontSize:12 }}>{format(position)}</Text>
              <Text style={{ color: colors.textMuted, fontSize:12 }}>{format(duration)}</Text>
            </View>
            <View style={{ flexDirection:'row', justifyContent:'center', gap:20, marginTop:16, flexWrap:'wrap' }}>
              <Button title='-10s' onPress={() => skip(-10000)} variant='outline' />
              <Button title={isPlaying ? 'Pause' : 'Play'} onPress={togglePlay} />
              <Button title='+10s' onPress={() => skip(10000)} variant='outline' />
              <Button title={playbackRate + 'x'} onPress={cycleSpeed} variant='outline' />
            </View>
          </View>
        </View>
      ) : (
        <Text style={{ color: colors.textMuted }}>No audio available for this recording.</Text>
      )}
      {recording ? (
        <View style={{ marginTop: 32 }}>
          <RecordingCommentsSection recordingId={recording.id} />
        </View>
      ) : null}
    </ScrollView>
  );
}
