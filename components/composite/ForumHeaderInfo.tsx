import React from 'react';
import { View, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ForumHeaderInfoProps {
  post: {
    category: string;
    author_user_id: string;
  };
  gradient: [string, string];
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  categoryIcon: string;
  commentCount: number;
}

export function ForumHeaderInfo({
  post,
  gradient,
  fadeAnim,
  slideAnim,
  categoryIcon,
  commentCount,
}: ForumHeaderInfoProps) {
  const { colors } = useThemeTokens();

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 16,
      }}
    >
      <View style={{
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: 'rgba(255,255,255,0.2)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
      }}>
        <Ionicons name={categoryIcon as any} size={24} color="white" />
      </View>
      
      <View style={{ flex: 1 }}>
        <Typography
          style={{
            color: 'rgba(255,255,255,0.8)',
            fontFamily: 'Inter_500Medium',
            fontSize: 12,
            textTransform: 'uppercase',
            letterSpacing: 0.5,
            marginBottom: 2,
          }}
        >
          {post.category}
        </Typography>
        <Typography
          variant="bodyXs"
          style={{
            color: 'rgba(255,255,255,0.7)',
            fontFamily: 'Inter_500Medium',
          }}
        >
          Forum Discussion
        </Typography>
      </View>
      
      <View style={{
        backgroundColor: 'rgba(255,255,255,0.15)',
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
      }}>
        <Ionicons name="chatbubble-outline" size={14} color="rgba(255,255,255,0.8)" />
        <Typography
          style={{
            color: 'rgba(255,255,255,0.8)',
            fontFamily: 'Inter_500Medium',
            fontSize: 12,
            marginLeft: 6,
          }}
        >
          {commentCount}
        </Typography>
      </View>
    </Animated.View>
  );
}