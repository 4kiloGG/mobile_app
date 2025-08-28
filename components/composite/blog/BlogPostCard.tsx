import React from 'react';
import { View, Image, TouchableOpacity } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { BlogPost } from '@/schemas/blog/post';
import clsx from 'clsx';

interface Props { post: BlogPost; onPress?: (p: BlogPost) => void }

export function BlogPostCard({ post, onPress }: Props) {
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={() => onPress?.(post)}>
      <Card className="flex-row gap-3 p-3">
        {post.hero_image_url ? (
          <Image source={{ uri: post.hero_image_url }} style={{ width: 80, height: 80, borderRadius: 8, backgroundColor: '#eee' }} />
        ) : (
          <View style={{ width: 80, height: 80, borderRadius: 8 }} className="bg-muted/30" />
        )}
        <View style={{ flex: 1 }}>
          <Typography numberOfLines={3} className="font-semibold text-base mb-1">{post.title}</Typography>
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
