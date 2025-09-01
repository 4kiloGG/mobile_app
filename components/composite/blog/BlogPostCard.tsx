import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { BlogPost } from '@/schemas/blog/post';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import clsx from 'clsx';

interface Props { post: BlogPost; onPress?: (p: BlogPost) => void }

export function BlogPostCard({ post, onPress }: Props) {
  const { isAdmin } = useAuth();
  const { colors } = useThemeTokens();
  const showDraft = isAdmin && post.status !== 'published';
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={() => onPress?.(post)}>
      <Card className="flex-row gap-3 p-3">
        {post.hero_image_url ? (
          <Image source={{ uri: post.hero_image_url }} style={{ width: 80, height: 80, borderRadius: 8, backgroundColor: '#eee' }} />
        ) : (
          <View style={{ width: 80, height: 80, borderRadius: 8 }} className="bg-muted/30" />
        )}
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection:'row', alignItems:'center', marginBottom:4 }}>
            <Typography numberOfLines={2} className="font-semibold text-base flex-shrink" style={{ flex:1 }}>{post.title}</Typography>
            {showDraft && (
              <View style={{ backgroundColor: colors.statusDraft, paddingHorizontal:8, paddingVertical:2, borderRadius:999, marginLeft:6 }}>
                <Typography variant="bodyXs" className="text-white">Draft</Typography>
              </View>
            )}
          </View>
          {!!post.summary && <Typography numberOfLines={2} variant="bodySm" className="text-muted-foreground">{post.summary}</Typography>}
          <View className="flex-row flex-wrap mt-2">
            {post.tags.slice(0,3).map(t => (
              <Typography key={t} variant="bodyXs" className="mr-2 text-primary">#{t}</Typography>
            ))}
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}
