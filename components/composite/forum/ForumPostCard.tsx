import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { ForumPost } from '@/schemas/forum/post';

interface Props { post: ForumPost; onPress?: (p: ForumPost) => void }

export function ForumPostCard({ post, onPress }: Props) {
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={() => onPress?.(post)}>
      <Card className="p-3">
        <Typography numberOfLines={2} className="font-semibold text-base mb-1">{post.title}</Typography>
        <Typography numberOfLines={3} variant="bodySm" className="text-muted-foreground mb-2">{post.body_markdown.replace(/[#!*_`>\-]/g,'').slice(0,160)}</Typography>
        <View className="flex-row flex-wrap mb-1">
          {post.tags.slice(0,3).map(t => (
            <Typography key={t} variant="bodyXs" className="mr-2 text-primary">#{t}</Typography>
          ))}
        </View>
        <Typography variant="bodyXs" className="text-muted-foreground">{post.category}</Typography>
      </Card>
    </TouchableOpacity>
  );
}
