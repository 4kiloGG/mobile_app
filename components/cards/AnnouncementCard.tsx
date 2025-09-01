import React from 'react';
import { View, Image, ImageBackground } from 'react-native';
import { Typography } from '../primitives/Typography';
import TagChip from '../primitives/TagChip';
import clsx from 'clsx';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface Props {
  title: string;
  tags?: string[] | null;
  image_path?: string | null;
  image_url?: string | null;
  image_alt?: string | null;
  created_at?: string;
  onPress?: () => void;
  loadingImage?: boolean;
}

export const AnnouncementCard: React.FC<Props> = ({ title, tags, image_path, image_url, image_alt, created_at }) => {
  const displayUri = image_url || image_path || undefined;
  const { colors, spacing } = useThemeTokens();
  return (
    <View className={clsx('mb-4 rounded-lg overflow-hidden bg-white border border-gray-200 shadow-sm')}>      
      {displayUri ? (
        <ImageBackground source={{ uri: displayUri }} accessibilityLabel={image_alt || undefined} style={{ width: '100%', aspectRatio: 16/9, justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.overlaySoft, padding: spacing[3] }}>
            <Typography variant="body" className="font-inter-semibold text-white" numberOfLines={2}>{title}</Typography>
            {created_at && <Typography variant="bodySmMuted" className="text-white/80 mt-1">{new Date(created_at).toLocaleDateString()}</Typography>}
          </View>
        </ImageBackground>
      ) : (
        <View className="w-full aspect-video bg-surface/70 items-center justify-center">
          <Typography variant="bodySmMuted">No Image</Typography>
        </View>
      )}
      <View className="px-3 py-2">
        {!displayUri && <Typography variant="body" className="font-inter-semibold mb-1" numberOfLines={2}>{title}</Typography>}
        {tags?.length ? (
          <View className="flex-row flex-wrap mt-1">
            {tags.map(t => <TagChip key={t} label={t} className="bg-lemongrass/40" />)}
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default AnnouncementCard;
