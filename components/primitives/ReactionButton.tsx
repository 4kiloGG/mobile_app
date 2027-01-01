import React, { useState, useRef } from 'react';
import { View, Pressable, Text, TouchableWithoutFeedback, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { Typography } from '@/components/primitives/Typography';
import { useReaction } from '@/hooks/useReaction';
import type { ReactionTarget } from '@/hooks/useReaction';
import type { ReactionSummary } from '@/services/reactions';

interface ReactionButtonProps {
  itemId: string;
  itemType: ReactionTarget;
  size?: 'sm' | 'md' | 'lg';
  showCounts?: boolean;
}

// Map emojis to backend enum values
const REACTION_MAPPING = {
  '👍': 'like',
  '❤️': 'love',
  '😂': 'haha',
  '😮': 'wow',
  '😢': 'sad',
  '😡': 'angry',
  '👏': 'clap',
  '🙏': 'pray',
  '🙏🏽': 'thanks',
  '👎': 'thumbs_down',
} as const;

// Map backend enum values back to emojis for display
const ENUM_TO_EMOJI = {
  'like': '👍',
  'love': '❤️',
  'haha': '😂',
  'wow': '😮',
  'sad': '😢',
  'angry': '😡',
  'clap': '👏',
  'pray': '🙏',
  'thanks': '🙏🏽',
  'thumbs_down': '👎',
} as const;

// Utility function to get top 2 reactions
export function getTopReactions(reactionCounts: Record<string, number>): Array<{emoji: string, count: number}> {
  const reactions = Object.entries(reactionCounts)
    .map(([reaction, count]) => ({
      emoji: ENUM_TO_EMOJI[reaction as keyof typeof ENUM_TO_EMOJI] || reaction,
      count
    }))
    .filter(r => r.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 2);
  
  return reactions;
}

export function ReactionButton({ 
  itemId, 
  itemType, 
  size = 'md',
  showCounts = true 
}: ReactionButtonProps) {
  const { colors } = useThemeTokens();
  const { isAuthenticated } = useAuth();
  const { summary, react, saving } = useReaction(itemType, itemId);
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef<View>(null);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const iconSize = size === 'sm' ? 16 : size === 'md' ? 20 : 24;
  const fontSize = size === 'sm' ? 11 : size === 'md' ? 13 : 15;

  // Close picker when clicking outside
  const handleClickOutside = () => {
    if (showPicker) {
      setShowPicker(false);
    }
  };

  // Animation for reaction click
  const animateReaction = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.2,
        duration: 150,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 300,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleReaction = (emoji: keyof typeof REACTION_MAPPING) => {
    react(REACTION_MAPPING[emoji]);
    setShowPicker(false);
    animateReaction();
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
    <>
      {/* Overlay to handle click outside */}
      {showPicker && (
        <TouchableWithoutFeedback onPress={handleClickOutside}>
          <View style={{
            position: 'absolute',
            top: -1000,
            left: -1000,
            right: -1000,
            bottom: -1000,
            zIndex: 1,
          }} />
        </TouchableWithoutFeedback>
      )}
      
      <View style={{ position: 'relative', zIndex: showPicker ? 2 : 1 }} ref={pickerRef}>
        {/* Main reaction button */}
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Pressable
            cssInterop={false}
            onPress={() => setShowPicker(!showPicker)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 8,
              paddingVertical: 4,
              borderRadius: 16,
              minWidth: 44, // Ensure minimum touch target
              minHeight: 32,
              backgroundColor: summary?.user_reaction 
                ? colors.primary + '20' 
                : pressed 
                ? colors.surfaceAlt 
                : 'transparent',
              opacity: saving ? 0.7 : 1,
            })}
            disabled={saving}
          >
            {summary?.user_reaction ? (
              <Text style={{ 
                fontSize: iconSize,
                minWidth: iconSize, // Prevent distortion
                textAlign: 'center'
              }}>
                {ENUM_TO_EMOJI[summary.user_reaction as keyof typeof ENUM_TO_EMOJI] || summary.user_reaction}
              </Text>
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
        </Animated.View>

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
            paddingHorizontal: 12,
            paddingVertical: 8,
            shadowColor: colors.shadowTint,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 12,
            elevation: 8,
            borderWidth: 1,
            borderColor: colors.borderSubtle,
            minWidth: 280, // Ensure adequate width to prevent distortion
            justifyContent: 'space-between',
          }}>
            {(Object.keys(REACTION_MAPPING) as (keyof typeof REACTION_MAPPING)[]).map((emoji) => {
              const backendValue = REACTION_MAPPING[emoji];
              const isSelected = summary?.user_reaction === backendValue;
              
              return (
                <Pressable
                  cssInterop={false}
                  key={emoji}
                  onPress={() => handleReaction(emoji)}
                  style={({ pressed }) => ({
                    paddingHorizontal: 8,
                    paddingVertical: 6,
                    borderRadius: 16,
                    minWidth: 36,
                    minHeight: 36,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: isSelected
                      ? colors.primary + '20' 
                      : pressed 
                      ? colors.surfaceAlt 
                      : 'transparent',
                  })}
                >
                  <Text style={{ 
                    fontSize: iconSize + 2,
                    textAlign: 'center'
                  }}>
                    {emoji}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>
    </>
  );
}

// Component to display top 2 reactions
interface TopReactionsProps {
  summary: ReactionSummary;
  size?: 'sm' | 'md' | 'lg';
}

export function TopReactions({ summary, size = 'md' }: TopReactionsProps) {
  const { colors } = useThemeTokens();
  const topReactions = getTopReactions(summary.reaction_counts);
  
  if (topReactions.length === 0) {
    return null;
  }

  const iconSize = size === 'sm' ? 14 : size === 'md' ? 16 : 18;
  const fontSize = size === 'sm' ? 11 : size === 'md' ? 12 : 14;

  return (
    <View style={{
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    }}>
      {topReactions.map((reaction, index) => (
        <View
          key={`${reaction.emoji}-${index}`}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: colors.surfaceAlt,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 12,
            gap: 4,
          }}
        >
          <Text style={{ fontSize: iconSize }}>
            {reaction.emoji}
          </Text>
          <Typography
            variant="bodyXs"
            style={{
              color: colors.textMuted,
              fontSize,
              fontFamily: 'Inter_500Medium',
            }}
          >
            {reaction.count}
          </Typography>
        </View>
      ))}
    </View>
  );
}