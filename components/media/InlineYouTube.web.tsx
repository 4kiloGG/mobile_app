import React, { useMemo } from 'react';
import { View } from 'react-native';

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
  if (!id) return null;
  return (
    <View style={[{ width: '100%', aspectRatio: 16/9, borderRadius: 12, overflow: 'hidden', backgroundColor: '#000' }, containerStyle]}> 
      {React.createElement('iframe', {
        src: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1${showControls ? '' : '&controls=0'}${autoPlay ? '&autoplay=1&mute=1' : ''}`,
        title: 'YouTube video player',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share',
        allowFullScreen: true,
        style: { width: '100%', height: '100%', border: 0 },
        onError: () => { onError && onError(new Error('iframe_load_failed')); },
      })}
    </View>
  );
};

export default InlineYouTube;
