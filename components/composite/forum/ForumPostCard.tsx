import React from 'react';
import { View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { TopReactions } from '@/components/primitives/ReactionButton';
import { ForumPost } from '@/schemas/forum/post';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { formatRelativeTime } from '@/utils/relative-time';

interface Props { post: ForumPost; onPress?: (p: ForumPost) => void }

// Using primary color system for consistency
const getPrimaryGradient = (colors: any): [string, string, string] => [colors.primary, colors.brandEmphasis, '#0A5D47'];

const categoryIcons: Record<string, string> = {
  'general': 'chatbubble-outline',
  'help': 'help-circle-outline',
  'announcement': 'megaphone-outline',
  'question': 'help-outline',
  'discussion': 'people-outline',
  'bug': 'bug-outline',
  'feature': 'bulb-outline',
};

export function ForumPostCard({ post, onPress }: Props) {
  const { colors } = useThemeTokens();
  
  // Use primary gradient for consistency
  const gradient = getPrimaryGradient(colors);
  
  const categoryIcon = categoryIcons[post.category.toLowerCase()] || 'chatbubble-outline';
  const cleanBody = post.body_markdown.replace(/[#!*_`>\-\[\]]/g, '').slice(0, 140);
  
  return (
    <Pressable
      cssInterop={false}
      onPress={() => onPress?.(post)}
      style={({ pressed }) => ({
        opacity: pressed ? 0.95 : 1,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View style={{
        backgroundColor: colors.surfaceElevated,
        borderRadius: 20,
        shadowColor: colors.shadowTint,
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 6,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        overflow: 'hidden',
      }}>
        {/* Header */}
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            flex: 1,
          }}>
            <View style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 12,
            }}>
              <Ionicons name={categoryIcon as any} size={16} color="white" />
            </View>
            
            <View style={{ flex: 1 }}>
              <Typography
                style={{
                  color: 'white',
                  fontFamily: 'Inter_600SemiBold',
                  fontSize: 12,
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                }}
              >
                {post.category}
              </Typography>
            </View>
          </View>
          
          <View style={{
            backgroundColor: 'rgba(255,255,255,0.15)',
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 12,
            flexDirection: 'row',
            alignItems: 'center',
          }}>
            <Ionicons name="chatbubble-outline" size={12} color="rgba(255,255,255,0.8)" />
            <Typography
              style={{
                color: 'rgba(255,255,255,0.8)',
                fontFamily: 'Inter_500Medium',
                fontSize: 11,
                marginLeft: 4,
              }}
            >
              {post.comment_count ?? 0}
            </Typography>
          </View>
        </LinearGradient>
        
        {/* Content */}
        <View style={{ padding: 16 }}>
          <Typography 
            numberOfLines={2} 
            style={{
              color: colors.charcoal,
              fontFamily: 'Inter_700Bold',
              fontSize: 16,
              lineHeight: 22,
              marginBottom: 8,
            }}
          >
            {post.title}
          </Typography>
          
          <Typography 
            numberOfLines={2} 
            style={{
              color: colors.textMuted,
              fontFamily: 'Inter_400Regular',
              fontSize: 14,
              lineHeight: 19,
              marginBottom: 12,
            }}
          >
            {cleanBody}
          </Typography>
          
          {/* Tags */}
          {post.tags.length > 0 && (
            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              marginBottom: 12,
              gap: 6,
            }}>
              {post.tags.slice(0, 4).map(tag => (
                <View
                  key={tag}
                  style={{
                    backgroundColor: colors.primary + '10',
                    paddingHorizontal: 8,
                    paddingVertical: 4,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: colors.primary + '20',
                  }}
                >
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: colors.primary,
                      fontFamily: 'Inter_500Medium',
                      fontSize: 10,
                    }}
                  >
                    #{tag}
                  </Typography>
                </View>
              ))}
            </View>
          )}
          
          {/* Footer */}
          <View style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}>
              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons 
                  name="time-outline" 
                  size={12} 
                  color={colors.textMuted} 
                />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                    marginLeft: 4,
                    fontSize: 11,
                  }}
                >
                  {[post.author_name, formatRelativeTime(post.created_at)].filter(Boolean).join(' · ')}
                </Typography>
              </View>
              
              {/* TODO: Show top reactions when reactions data is available from API
              {post.reactions && post.reactions.total_reactions > 0 && (
                <TopReactions 
                  summary={post.reactions} 
                  size="sm" 
                />
              )} */}
            </View>
            
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
            }}>
              <View style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                backgroundColor: colors.primary + '20',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Ionicons 
                  name="chevron-forward" 
                  size={12} 
                  color={colors.primary} 
                />
              </View>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
