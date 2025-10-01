import React from 'react';
import { View, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { ReactionButton } from '@/components/primitives/ReactionButton';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { formatRelativeTime } from '@/utils/relative-time';
import type { ForumPost } from '@/schemas/forum/post';

interface ForumPostContentProps {
  post: ForumPost;
  gradient: [string, string];
  fadeAnim: Animated.Value;
  slideAnim: Animated.Value;
  categoryIcon: string;
  commentCount: number;
}

export function ForumPostContent({
  post,
  gradient,
  fadeAnim,
  slideAnim,
  categoryIcon,
  commentCount,
}: ForumPostContentProps) {
  const { colors } = useThemeTokens();

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        padding: 20,
        marginTop: -20,
      }}
    >
      {/* Main Post Card */}
      <View style={{
        backgroundColor: colors.surfaceElevated,
        borderRadius: 20,
        padding: 24,
        shadowColor: colors.shadowTint,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        marginBottom: 20,
      }}>
        {/* Post Header */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginBottom: 16,
        }}>
          <View style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: gradient[0] + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 12,
          }}>
            <Ionicons name={categoryIcon as any} size={20} color={gradient[0]} />
          </View>
          
          <View style={{ flex: 1 }}>
            <Typography
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_500Medium',
                fontSize: 12,
              }}
            >
              {formatRelativeTime(post.created_at)}
            </Typography>
            <Typography
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_500Medium',
                fontSize: 11,
              }}
            >
              by User {post.author_user_id.slice(0, 6)}
            </Typography>
          </View>
        </View>

        {/* Title */}
        <Typography
          style={{
            color: colors.charcoal,
            fontFamily: 'Inter_700Bold',
            fontSize: 20,
            lineHeight: 28,
            marginBottom: 16,
          }}
        >
          {post.title}
        </Typography>

        {/* Tags */}
        {post.tags.length > 0 && (
          <View style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            marginBottom: 20,
            gap: 8,
          }}>
            {post.tags.map(tag => (
              <View
                key={tag}
                style={{
                  backgroundColor: gradient[0] + '10',
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: gradient[0] + '20',
                }}
              >
                <Typography
                  variant="bodyXs"
                  style={{
                    color: gradient[0],
                    fontFamily: 'Inter_500Medium',
                    fontSize: 11,
                  }}
                >
                  #{tag}
                </Typography>
              </View>
            ))}
          </View>
        )}

        {/* Content */}
        <View style={{ marginTop: 8 }}>
          <MarkdownRenderer content={post.body_markdown} />
        </View>

        {/* Reactions */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginTop: 24,
          paddingTop: 20,
          borderTopWidth: 1,
          borderTopColor: colors.borderSubtle,
        }}>
          <ReactionButton
            itemId={post.id}
            itemType="forum_post"
            size="md"
            showCounts={true}
          />
        </View>
      </View>
    </Animated.View>
  );
}