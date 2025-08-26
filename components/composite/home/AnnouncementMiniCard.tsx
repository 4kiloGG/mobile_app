import React from 'react';
import { View, ImageBackground, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import TagChip from '@/components/primitives/TagChip';
import clsx from 'clsx';
import GradientCard from '@/components/primitives/GradientCard';

interface Props {
  title: string;
  image_url?: string | null;
  image_path?: string | null;
  image_alt?: string | null;
  tags?: string[] | null;
  onPress?: () => void;
  gradient?: 'cardBlue' | 'cardGreen' | 'cardYellow' | 'cardPurple';
}

export const AnnouncementMiniCard: React.FC<Props> = ({ title, image_url, image_path, image_alt, tags, onPress, gradient }) => {
  const uri = image_url || image_path || undefined;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className="w-48 mr-3" style={{ width: 180 }}>
      <View className={clsx('rounded-2xl overflow-hidden bg-white/5 border border-gray-200/20 shadow-sm')}>
        {uri ? (
          <ImageBackground source={{ uri }} accessibilityLabel={image_alt || undefined} style={{ width: '100%', aspectRatio: 4/3, justifyContent: 'flex-end' }}>
            <View style={{ backgroundColor: 'rgba(0,0,0,0.35)', padding: 8 }}>
              <Typography variant="bodySm" className="text-white font-inter-semibold" numberOfLines={2}>{title}</Typography>
            </View>
          </ImageBackground>
        ) : (
          gradient ? (
            <GradientCard gradient={gradient} padded={false} rounded>
              <View style={{ width: '100%', aspectRatio: 4/3, justifyContent:'center', alignItems:'center' }}>
                <Typography variant="bodySm" className="text-white font-inter-semibold" numberOfLines={2}>{title}</Typography>
              </View>
            </GradientCard>
          ) : (
            <View className="w-full aspect-[4/3] bg-surface/60 items-center justify-center">
              <Typography variant="bodySmMuted">No Image</Typography>
            </View>
          )
        )}
        <View className="px-2 py-2">
          {!uri && <Typography variant="bodySm" className="font-inter-semibold mb-1" numberOfLines={2}>{title}</Typography>}
          {tags?.length ? (
            <View className="flex-row flex-wrap -m-0.5">
              {tags.slice(0,2).map(t => <TagChip key={t} label={t} className="m-0.5 px-2 py-0.5" />)}
              {tags.length > 2 && <TagChip label={`+${tags.length-2}`} className="m-0.5 px-2 py-0.5" />}
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

export default AnnouncementMiniCard;
