import React from 'react';
import { View, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { ReactionButton, TopReactions } from '@/components/primitives/ReactionButton';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { formatRelativeTime } from '@/utils/relative-time';
import type { BlogPost } from '@/schemas/blog/post';

interface BlogPostContentProps {
  post: BlogPost;
  gradient: [string, string];
  canManage: boolean;
  onPublish?: () => void;
  publishing?: boolean;
}

export function BlogPostContent({
  post,
  gradient,
  canManage,
  onPublish,
  publishing = false,
}: BlogPostContentProps) {
  const { colors } = useThemeTokens();
  const gradientIndex = Math.abs(post.slug.split('').reduce((a, b) => a + b.charCodeAt(0), 0)) % 4;

  return (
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
    }}>
      {/* Header Info */}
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
          <Ionicons name="library-outline" size={20} color={gradient[0]} />
        </View>
        
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
            <Typography
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_500Medium',
                fontSize: 12,
              }}
            >
              {formatRelativeTime(post.created_at)}
            </Typography>
            
            {post.status !== 'published' && (
              <View style={{
                backgroundColor: colors.statusDraft || '#E3B341',
                paddingHorizontal: 8,
                paddingVertical: 2,
                borderRadius: 12,
                marginLeft: 8,
              }}>
                <Typography
                  variant="bodyXs"
                  style={{
                    color: 'white',
                    fontFamily: 'Inter_600SemiBold',
                    textTransform: 'capitalize',
                  }}
                >
                  {post.status}
                </Typography>
              </View>
            )}
          </View>
          
          <Typography
            style={{
              color: colors.textMuted,
              fontFamily: 'Inter_500Medium',
              fontSize: 12,
            }}
          >
            Blog Article
          </Typography>
        </View>
      </View>

      {/* Title */}
      <Typography
        style={{
          color: colors.charcoal,
          fontFamily: 'Inter_700Bold',
          fontSize: 24,
          lineHeight: 32,
          marginBottom: 16,
        }}
      >
        {post.title}
      </Typography>

      {/* Summary */}
      {post.summary && (
        <Typography
          style={{
            color: colors.textMuted,
            fontFamily: 'Inter_400Regular',
            fontSize: 16,
            lineHeight: 24,
            marginBottom: 20,
            fontStyle: 'italic',
          }}
        >
          {post.summary}
        </Typography>
      )}

      {/* Tags */}
      {post.tags.length > 0 && (
        <View style={{
          flexDirection: 'row',
          flexWrap: 'wrap',
          marginBottom: 24,
          gap: 8,
        }}>
          {post.tags.map(tag => (
            <View
              key={tag}
              style={{
                backgroundColor: gradient[0] + '15',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}
            >
              <Typography
                variant="bodyXs"
                style={{
                  color: gradient[0],
                  fontFamily: 'Inter_600SemiBold',
                  fontSize: 11,
                }}
              >
                #{tag}
              </Typography>
            </View>
          ))}
        </View>
      )}

      {/* Admin Actions */}
      {canManage && post.status !== 'published' && onPublish && (
        <View style={{
          flexDirection: 'row',
          marginBottom: 24,
          gap: 12,
        }}>
          <Pressable
            disabled={publishing}
            onPress={onPublish}
            style={{
              backgroundColor: publishing ? colors.primary + '80' : colors.primary,
              paddingHorizontal: 16,
              paddingVertical: 10,
              borderRadius: 12,
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            {publishing && <ActivityIndicator size="small" color="white" style={{ marginRight: 6 }} />}
            <Typography
              style={{
                color: 'white',
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              {publishing ? 'Publishing...' : 'Publish Now'}
            </Typography>
          </Pressable>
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
          itemType="blog_post"
          size="md"
          showCounts={true}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Ionicons name="chatbubble-outline" size={16} color={colors.textMuted} />
          <Typography
            variant="bodySm"
            style={{
              color: colors.textMuted,
              fontFamily: 'Inter_500Medium',
              marginLeft: 6,
            }}
          >
            {post.comment_count ?? 0}
          </Typography>
        </View>
      </View>
    </View>
  );
}