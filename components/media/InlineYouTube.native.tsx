import React, { useState, useMemo } from 'react';
import { View, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import YoutubePlayer from 'react-native-youtube-iframe';

interface InlineYouTubeProps {
  url?: string | null;
  videoId?: string | null;
  autoPlay?: boolean;
  showControls?: boolean;
  containerStyle?: any;
  onError?: (e: Error) => void;
}

function extractId(input?: string | null): string | null {
  if (!input) return null;
  try {
    const u = new URL(input);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const seg = u.pathname.split('/').filter(Boolean);
      return seg[0] || null;
    }
    if (host.includes('youtube')) {
      if (u.pathname.startsWith('/watch')) {
        return u.searchParams.get('v');
      }
      const seg = u.pathname.split('/').filter(Boolean);
      if (seg.length >= 2 && ['shorts', 'embed', 'live'].includes(seg[0])) {
        return seg[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const InlineYouTube: React.FC<InlineYouTubeProps> = ({
  url,
  videoId,
  autoPlay = false,
  showControls = true,
  containerStyle,
  onError,
}) => {
  const id = useMemo(() => videoId || extractId(url), [videoId, url]);
  const [playing, setPlaying] = useState(autoPlay);

  if (!id) return null;

  return (
    <View style={[{ width: '100%', aspectRatio: 16/9, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000', position: 'relative' }, containerStyle]}>
      <YoutubePlayer
        height={220}
        play={playing}
        videoId={id}
        onChangeState={(state: string) => {
          if (state === 'ended') setPlaying(false);
        }}
        onError={(e: unknown) => {
          const err = e instanceof Error ? e : new Error(String(e));
          onError && onError(err);
        }}
        webProps={{ allowFullScreen: true }}
      />
      <Pressable
        accessibilityRole="button"
        onPress={() => setPlaying((p) => !p)}
        style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: '#2563eb', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}
      >
        <Typography className="text-white">{playing ? 'Pause' : 'Play'}</Typography>
      </Pressable>
    </View>
  );
};

export default InlineYouTube;
