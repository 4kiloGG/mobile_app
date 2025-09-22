import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { getRecording } from '@/services/courses';
import { useThemeTokens } from '@/contexts/ThemeContext';

import { playAudio, pauseAudio, resumeAudio, getCurrentSound, stopAudio, getCurrentAudioUrl } from '@/utils/AudioManager';
import { getAudioState } from '@/utils/AudioCache';
import Button from '@/components/primitives/Button';
import { Slider } from '@miblanchard/react-native-slider';
import RecordingCommentsSection from '@/components/composite/recording/RecordingCommentsSection';

export default function RecordingPlayerScreen() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  useEffect(() => {
    let interval: number | null = null;
    const poll = async () => {
      const sound = getCurrentSound();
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
  }, [isPlaying, isSeeking]);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [recording, setRecording] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!id || !token) return;
      try {
        setLoading(true);
        const rec = await getRecording(token, id as string);
        if (!mounted) return;
        setRecording(rec.recording);

        // 1. Read cached state first and set UI instantly
        if (rec.recording?.audio_url) {
          const cached = await getAudioState(rec.recording.audio_url);
          if (cached) {
            setPosition(cached.position);
            setPlaybackRate(cached.speed);
            setIsPlaying(cached.isPlaying);
          } else {
            setPosition(0);
            setPlaybackRate(1.0);
            setIsPlaying(false);
          }
        }

        // 2. Sync with AudioManager after initial render
        const sound = getCurrentSound();
        const currentAudioUrl = getCurrentAudioUrl ? getCurrentAudioUrl() : null;
        if (sound && rec.recording?.audio_url && currentAudioUrl === rec.recording.audio_url) {
          const status = await sound.getStatusAsync();
          if ('isLoaded' in status && status.isLoaded) {
            setPosition(status.positionMillis);
            setDuration(status.durationMillis || 0);
            setIsPlaying(status.isPlaying);
            setPlaybackRate(status.rate || 1.0);
          }
        }
      } catch (e: any) {
        if (mounted) setError(e?.message || 'Failed to load recording');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => { mounted = false; };
  }, [id, token]);

  async function playOrResume() {
    if (!recording?.audio_url) return;
    const sound = getCurrentSound();
    if (sound) {
      const status = await sound.getStatusAsync();
      if (status.isLoaded && !status.isPlaying) {
        await resumeAudio();
      }
    } else {
      await playAudio(recording.audio_url, onPlaybackUpdate, playbackRate);
    }
  }

  function onPlaybackUpdate(status: any) {
    if (!status.isLoaded) return;
    if (status.positionMillis) setPosition(status.positionMillis);
    if (status.durationMillis) setDuration(status.durationMillis);
    setIsPlaying(status.isPlaying);
  }

  async function togglePlay() {
    const sound = getCurrentSound();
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
      await playAudio(recording.audio_url, onPlaybackUpdate, playbackRate);
      setIsPlaying(true); // update button immediately
    }
  }

  async function seekTo(millis: number) {
    const sound = getCurrentSound();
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
    const sound = getCurrentSound();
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

  if (loading) return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><ActivityIndicator/></View>;
  if (error) return <View style={{ flex:1, padding:16, backgroundColor: colors.bg }}><Text style={{ color: colors.textMuted }}>{error}</Text></View>;

  return (
    <View style={{ flex:1, backgroundColor: colors.bg, padding:16 }}>
      <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>Recording Player</Text>
      {recording && recording.audio_url ? (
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
      {/* Collapsible, scrollable comment section for recording */}
      <View style={{ marginTop: 32, flex: 1 }}>
        <RecordingCommentsSection recordingId={id as string} />
      </View>
    </View>
  );
}