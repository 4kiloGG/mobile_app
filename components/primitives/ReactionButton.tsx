import React, { useState, useEffect } from 'react';
import { View, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import * as ReactionsService from '@/services/reactions';

type ReactionType = 'blog_post' | 'forum_post' | 'forum_comment' | 'blog_comment';

interface ReactionButtonProps {
  itemId: string;
  itemType: ReactionType;
  initialSummary?: ReactionsService.ReactionSummary;
  size?: 'sm' | 'md' | 'lg';
  showCounts?: boolean;
}

const REACTION_EMOJIS = {
  '👍': 'thumbs-up',
  '❤️': 'heart',
  '😂': 'happy',
  '😮': 'surprised',
  '😢': 'sad',
  '😡': 'angry',
} as const;

const REACTION_NAMES = {
  '👍': 'Like',
  '❤️': 'Love',
  '😂': 'Funny',
  '😮': 'Wow',
  '😢': 'Sad',
  '😡': 'Angry',
} as const;

export function ReactionButton({ 
  itemId, 
  itemType, 
  initialSummary,
  size = 'md',
  showCounts = true 
}: ReactionButtonProps) {
  const { colors } = useThemeTokens();
  const { token, isAuthenticated } = useAuth();
  const [summary, setSummary] = useState<ReactionsService.ReactionSummary | null>(initialSummary || null);
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const iconSize = size === 'sm' ? 16 : size === 'md' ? 20 : 24;
  const fontSize = size === 'sm' ? 11 : size === 'md' ? 13 : 15;

  useEffect(() => {
    if (!token || !isAuthenticated || initialSummary) return;
    
    const loadReactions = async () => {
      try {
        let reactionSummary: ReactionsService.ReactionSummary;
        switch (itemType) {
          case 'blog_post':
            reactionSummary = await ReactionsService.getBlogPostReactions(itemId, token);
            break;
          case 'forum_post':
            reactionSummary = await ReactionsService.getForumPostReactions(itemId, token);
            break;
          case 'forum_comment':
            reactionSummary = await ReactionsService.getForumCommentReactions(itemId, token);
            break;
          default:
            return;
        }
        setSummary(reactionSummary);
      } catch (error) {
        console.warn('Failed to load reactions:', error);
      }
    };

    loadReactions();
  }, [itemId, itemType, token, isAuthenticated, initialSummary]);

  const handleReaction = async (reaction: string) => {
    if (!token || !isAuthenticated || loading) return;
    
    setLoading(true);
    try {
      let newSummary: ReactionsService.ReactionSummary;
      
      // If user already has this reaction, remove it; otherwise set it
      const isRemoving = summary?.user_reaction === reaction;
      
      if (isRemoving) {
        switch (itemType) {
          case 'blog_post':
            newSummary = await ReactionsService.removeBlogPostReaction(itemId, token);
            break;
          case 'forum_post':
            newSummary = await ReactionsService.removeForumPostReaction(itemId, token);
            break;
          case 'forum_comment':
            newSummary = await ReactionsService.removeForumCommentReaction(itemId, token);
            break;
          default:
            return;
        }
      } else {
        switch (itemType) {
          case 'blog_post':
            newSummary = await ReactionsService.setBlogPostReaction(itemId, reaction, token);
            break;
          case 'forum_post':
            newSummary = await ReactionsService.setForumPostReaction(itemId, reaction, token);
            break;
          case 'forum_comment':
            newSummary = await ReactionsService.setForumCommentReaction(itemId, reaction, token);
            break;
          default:
            return;
        }
      }
      
      setSummary(newSummary);
      setShowPicker(false);
    } catch (error) {
      console.error('Failed to set reaction:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return showCounts && summary?.total_reactions ? (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Ionicons name="heart-outline" size={iconSize} color={colors.textMuted} />
        {showCounts && (
          <Typography
            variant="bodyXs"
            style={{
              color: colors.textMuted,
              marginLeft: 4,
              fontSize,
            }}
          >
            {summary.total_reactions}
          </Typography>
        )}
      </View>
    ) : null;
  }

  return (
    <View style={{ position: 'relative' }}>
      {/* Main reaction button */}
      <Pressable
        onPress={() => setShowPicker(!showPicker)}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 8,
          paddingVertical: 4,
          borderRadius: 16,
          backgroundColor: summary?.user_reaction 
            ? colors.primary + '20' 
            : pressed 
            ? colors.surfaceAlt 
            : 'transparent',
          opacity: loading ? 0.7 : 1,
        })}
        disabled={loading}
      >
        {summary?.user_reaction ? (
          <Text style={{ fontSize: iconSize }}>{summary.user_reaction}</Text>
        ) : (
          <Ionicons 
            name="heart-outline" 
            size={iconSize} 
            color={colors.textMuted} 
          />
        )}
        
        {showCounts && summary && summary.total_reactions > 0 && (
          <Typography
            variant="bodyXs"
            style={{
              color: summary.user_reaction ? colors.primary : colors.textMuted,
              marginLeft: 4,
              fontSize,
              fontFamily: 'Inter_600SemiBold',
            }}
          >
            {summary.total_reactions}
          </Typography>
        )}
      </Pressable>

      {/* Reaction picker */}
      {showPicker && (
        <View style={{
          position: 'absolute',
          bottom: '100%',
          left: 0,
          marginBottom: 8,
          flexDirection: 'row',
          backgroundColor: colors.surfaceElevated,
          borderRadius: 24,
          paddingHorizontal: 8,
          paddingVertical: 8,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 8,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        }}>
          {Object.keys(REACTION_EMOJIS).map((emoji) => (
            <Pressable
              key={emoji}
              onPress={() => handleReaction(emoji)}
              style={({ pressed }) => ({
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 16,
                backgroundColor: summary?.user_reaction === emoji 
                  ? colors.primary + '20' 
                  : pressed 
                  ? colors.surfaceAlt 
                  : 'transparent',
              })}
            >
              <Text style={{ fontSize: iconSize + 4 }}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}