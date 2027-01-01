import React from 'react';
import { View, Image, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Typography } from '@/components/primitives/Typography';
import { TopReactions } from '@/components/primitives/ReactionButton';
import { BlogPost } from '@/schemas/blog/post';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { formatRelativeTime } from '@/utils/relative-time';

interface Props { post: BlogPost; onPress?: (p: BlogPost) => void }

// Using primary color system for consistency
const getPrimaryGradient = (colors: any): [string, string, string] => [colors.primary, colors.brandEmphasis, '#0A5D47'];

export function BlogPostCard({ post, onPress }: Props) {
  const { isAdmin } = useAuth();
  const { colors } = useThemeTokens();
  const showDraft = isAdmin && post.status !== 'published';
  
  // Use primary gradient for consistency
  const gradient = getPrimaryGradient(colors);
  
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
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 8,
        borderWidth: 1,
        borderColor: colors.borderSubtle,
        overflow: 'hidden',
      }}>
        {/* Header Image */}
        {post.hero_image_url ? (
          <View style={{ position: 'relative' }}>
            <Image 
              source={{ uri: post.hero_image_url }} 
              style={{ 
                width: '100%', 
                height: 160, 
                backgroundColor: colors.surfaceAlt 
              }} 
            />
            {/* Gradient Overlay */}
            <LinearGradient
              colors={['transparent', colors.charcoal + '80']}
              style={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 60,
              }}
            />
            
            {/* Draft Badge */}
            {showDraft && (
              <View style={{
                position: 'absolute',
                top: 12,
                right: 12,
                backgroundColor: colors.statusDraft,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
                shadowColor: colors.shadowTint,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.2,
                shadowRadius: 4,
                elevation: 4,
              }}>
                <Typography 
                  variant="bodyXs" 
                  style={{ 
                    color: 'white', 
                    fontFamily: 'Inter_600SemiBold' 
                  }}
                >
                  Draft
                </Typography>
              </View>
            )}
          </View>
        ) : (
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              height: 160,
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <View style={{
              width: 60,
              height: 60,
              borderRadius: 30,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Ionicons name="library-outline" size={28} color="white" />
            </View>
            
            {/* Draft Badge */}
            {showDraft && (
              <View style={{
                position: 'absolute',
                top: 12,
                right: 12,
                backgroundColor: 'rgba(0,0,0,0.3)',
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 16,
              }}>
                <Typography 
                  variant="bodyXs" 
                  style={{ 
                    color: 'white', 
                    fontFamily: 'Inter_600SemiBold' 
                  }}
                >
                  Draft
                </Typography>
              </View>
            )}
          </LinearGradient>
        )}
        
        {/* Content */}
        <View style={{ padding: 20 }}>
          <Typography 
            numberOfLines={2} 
            style={{
              color: colors.charcoal,
              fontFamily: 'Inter_700Bold',
              fontSize: 18,
              lineHeight: 24,
              marginBottom: 8,
            }}
          >
            {post.title}
          </Typography>
          
          {post.summary && (
            <Typography 
              numberOfLines={3} 
              style={{
                color: colors.textMuted,
                fontFamily: 'Inter_400Regular',
                fontSize: 14,
                lineHeight: 20,
                marginBottom: 16,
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
              marginBottom: 16,
              gap: 8,
            }}>
              {post.tags.slice(0, 3).map(tag => (
                <View
                  key={tag}
                  style={{
                    backgroundColor: colors.primary + '15',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
                  }}
                >
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: colors.primary,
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
                  size={14} 
                  color={colors.textMuted} 
                />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                    marginLeft: 6,
                  }}
                >
                  {formatRelativeTime(post.created_at)}
                </Typography>
              </View>

              <View style={{
                flexDirection: 'row',
                alignItems: 'center',
              }}>
                <Ionicons
                  name="chatbubble-outline"
                  size={14}
                  color={colors.textMuted}
                />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    fontFamily: 'Inter_500Medium',
                    marginLeft: 4,
                  }}
                >
                  {post.comment_count ?? 0}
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
              width: 24,
              height: 24,
              borderRadius: 12,
              backgroundColor: colors.primary + '20',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Ionicons 
                name="chevron-forward" 
                size={14} 
                color={colors.primary} 
              />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
