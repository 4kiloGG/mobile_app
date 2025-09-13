import { useLocalSearchParams } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect, useState, useRef } from 'react';
import { View, Text, ActivityIndicator, FlatList, TextInput, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { listRecordingComments, createRecordingComment, RecordingComment, getRecording } from '../../../services/courses';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { Audio } from 'expo-av';
import { Slider } from '@miblanchard/react-native-slider';

interface RecordingMeta { id: string; title?: string; cover_image_url?: string | null; audio_url?: string; }

export default function RecordingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors } = useThemeTokens();
  const [comments, setComments] = useState<RecordingComment[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [sentiment, setSentiment] = useState<'neutral' | 'question' | 'emotion' | 'insight'>('neutral');
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [metaLoading, setMetaLoading] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const posInterval = useRef<NodeJS.Timer | null>(null);

  // Placeholder meta fetch (could extend endpoint later)
  const meta: RecordingMeta = { id: id || '' };

  // Fetch real metadata
  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!id) return;
      try {
        setMetaLoading(true);
        const rec = await getRecording(token!, id as string);
        if (!mounted) return;
        setRecording(rec);
      } catch (e: any) {
        if (mounted) setMetaError(e?.message || 'Failed to load');
      } finally {
        if (mounted) setMetaLoading(false);
      }
    }
    if (token) load();
    return () => { mounted = false; };
  }, [id, token]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      if (!token || !id) { setLoading(false); return; }
      try {
        const res: any = await listRecordingComments(token, id);
        if (!mounted) return;
        setComments(res.items || []);
        setNextCursor(res.next_cursor || null);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token, id]);

  async function loadMore() {
    if (!token || !id || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res: any = await listRecordingComments(token, id, nextCursor);
      setComments(prev => [...prev, ...(res.items || [])]);
      setNextCursor(res.next_cursor || null);
    } finally { setLoadingMore(false); }
  }

  async function ensureSound() {
    if (sound) return sound;
    // We need real audio_url; currently meta placeholder -> skip if none
    if (!meta.audio_url) return null;
    const { sound: s } = await Audio.Sound.createAsync({ uri: meta.audio_url }, {}, onPlaybackUpdate);
    setSound(s);
    const status = await s.getStatusAsync();
    if ('durationMillis' in status && status.durationMillis) setDuration(status.durationMillis);
    return s;
  }

  function onPlaybackUpdate(status: any) {
    if (!status.isLoaded) return;
    if (status.positionMillis) setPosition(status.positionMillis);
    if (status.durationMillis) setDuration(status.durationMillis);
    setIsPlaying(status.isPlaying);
  }

  async function togglePlay() {
    const s = await ensureSound();
    if (!s) return;
    const st = await s.getStatusAsync();
    if ('isPlaying' in st && st.isPlaying) await s.pauseAsync(); else await s.playAsync();
  }

  async function stop() {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.setPositionAsync(0);
    }
  }

  async function seekTo(millis: number) {
    if (soundRef.current) {
      await soundRef.current.setPositionAsync(millis);
    }
  }

  async function skip(delta: number) {
    const target = Math.min(Math.max(position + delta, 0), duration || position + delta);
    await seekTo(target);
  }

  async function cycleSpeed() {
    const speeds = [1.0, 1.25, 1.5, 1.75, 2.0];
    const idx = speeds.indexOf(playbackRate);
    const next = speeds[(idx + 1) % speeds.length];
    setPlaybackRate(next);
    if (soundRef.current) {
      const status = await soundRef.current.getStatusAsync();
      if (status.isLoaded) await soundRef.current.setRateAsync(next, true);
    }
  }

  function format(ms: number) {
    const total = Math.floor(ms / 1000);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${s.toString().padStart(2,'0')}`;
  }

  async function postComment() {
    if (!body.trim() || !token || !id) return;
    setPosting(true);
    try {
      const res: any = await createRecordingComment(token, id, { body: body.trim(), sentiment });
      setComments((prev) => [...prev, res.comment]);
      setBody('');
      setSentiment('neutral');
    } finally { setPosting(false); }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex:1, backgroundColor: colors.bg }}>
      <View style={{ flex:1, padding:16 }}>
        <Text style={{ fontSize:20, fontWeight:'600', color: colors.charcoal, marginBottom:12 }}>Recording</Text>
        {/* Enhanced audio controls */}
        {metaLoading && <Text style={{ color: colors.textMuted }}>Loading...</Text>}
        {metaError && <Text style={{ color: 'red' }}>{metaError}</Text>}
        {recording?.audio_url && !metaLoading && (
          <View style={{ marginVertical:16 }}>
            <Text style={{ color: colors.charcoal, fontWeight:'600', marginBottom:8 }}>{recording.title}</Text>
            <View style={{ backgroundColor: colors.surface, padding:12, borderRadius:12 }}>
              <Slider
                value={position}
                minimumValue={0}
                maximumValue={duration || 1}
                step={1000}
                onSlidingStart={() => setIsSeeking(true)}
                onSlidingComplete={val => { setIsSeeking(false); seekTo(Array.isArray(val) ? val[0] : val); }}
                minimumTrackTintColor={colors.primary}
                maximumTrackTintColor={colors.borderSubtle}
                thumbTintColor={colors.primary}
              />
              <View style={{ flexDirection:'row', justifyContent:'space-between', marginTop:4 }}>
                <Text style={{ color: colors.textMuted, fontSize:12 }}>{format(position)}</Text>
                <Text style={{ color: colors.textMuted, fontSize:12 }}>{format(duration)}</Text>
              </View>
              <View style={{ flexDirection:'row', justifyContent:'center', gap:20, marginTop:16, flexWrap:'wrap' }}>
                <Button title='-15s' onPress={() => skip(-15000)} variant='outline' />
                <Button title={isPlaying ? 'Pause' : 'Play'} onPress={togglePlay} loading={posting} />
                <Button title='+15s' onPress={() => skip(15000)} variant='outline' />
                <Button title='Stop' onPress={stop} variant='outline' />
                <Button title={playbackRate + 'x'} onPress={cycleSpeed} variant='outline' />
              </View>
            </View>
          </View>
        )}
        <Text style={{ fontWeight:'600', color: colors.charcoal, marginBottom:4 }}>Discussion</Text>
        {loading ? <ActivityIndicator/> : (
          <FlatList
            data={comments}
            keyExtractor={(i) => i.id}
            ListEmptyComponent={<Text style={{ color: colors.textMuted }}>No comments yet.</Text>}
            renderItem={({ item }) => (
              <View style={{ paddingVertical:8, borderBottomColor: colors.borderSubtle, borderBottomWidth:1 }}>
                <View style={{ flexDirection:'row', marginBottom:2 }}>
                  <Text style={{ color: colors.primary, fontSize:12, fontWeight:'600', marginRight:6 }}>{item.sentiment.toUpperCase()}</Text>
                  <Text style={{ color: colors.textMuted, fontSize:12 }}>{new Date(item.created_at).toLocaleString()}</Text>
                </View>
                <Text style={{ color: colors.charcoal }}>{item.body}</Text>
              </View>
            )}
            ListFooterComponent={nextCursor ? (
              <View style={{ paddingVertical:12 }}>
                <Button title={loadingMore ? 'Loading…' : 'Load More'} onPress={loadMore} disabled={loadingMore} loading={loadingMore} variant='outline' />
              </View>
            ) : null}
            style={{ flex:1 }}
          />
        )}
        <View style={{ marginTop:12 }}>
          <View style={{ flexDirection:'row', flexWrap:'wrap', gap:8, marginBottom:8 }}>
            {(['neutral','question','emotion','insight'] as const).map((s) => (
              <TouchableOpacity key={s} onPress={() => setSentiment(s)} style={{ paddingVertical:6, paddingHorizontal:12, borderRadius:16, backgroundColor: sentiment===s? colors.primary : colors.surface, borderWidth:1, borderColor: colors.borderSubtle }}>
                <Text style={{ color: sentiment===s? '#fff' : colors.textMuted, fontSize:12 }}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            placeholder="Add a comment"
            placeholderTextColor={colors.textMuted}
            value={body}
            onChangeText={setBody}
            multiline
            style={{ backgroundColor: colors.surface, borderColor: colors.borderSubtle, borderWidth:1, borderRadius:8, padding:12, minHeight:80, color: colors.charcoal }}
          />
          <View style={{ marginTop:8, alignItems:'flex-end' }}>
            <Button title={posting ? 'Posting…' : 'Post'} onPress={postComment} disabled={!body.trim() || posting} loading={posting} />
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
