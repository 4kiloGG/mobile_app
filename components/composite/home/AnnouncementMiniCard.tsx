import React, { useRef } from 'react';
import { View, ImageBackground, Pressable, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import TagChip from '@/components/primitives/TagChip';
import Skeleton from '@/components/primitives/Skeleton';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { EVENT_GRADIENTS } from '@/utils/event-colors';

interface Props {
  title: string;
  image_url?: string | null;
  image_path?: string | null;
  image_alt?: string | null;
  tags?: string[] | null;
  onPress?: () => void;
  gradient?: 'cardBlue' | 'cardGreen' | 'cardYellow' | 'cardPurple';
  loading?: boolean;
}

const gradientColors = {
  cardBlue: EVENT_GRADIENTS[4],
  cardGreen: EVENT_GRADIENTS[5],
  cardYellow: EVENT_GRADIENTS[2],
  cardPurple: EVENT_GRADIENTS[0],
};

export const AnnouncementMiniCard: React.FC<Props> = ({ 
  title, 
  image_url, 
  image_path, 
  image_alt, 
  tags, 
  onPress, 
  gradient,
  loading = false 
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const uri = image_url || image_path || undefined;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      friction: 4,
    }).start();
  };

  if (loading) {
    return (
      <View style={{ width: 200, marginRight: 16 }}>
        <Skeleton width="100%" height={140} className="rounded-2xl mb-3" />
        <Skeleton width="80%" height={16} className="rounded mb-2" />
        <Skeleton width="60%" height={12} className="rounded" />
      </View>
    );
  }

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable 
        accessibilityRole="button" 
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{ width: 200 }}
      >
        <View style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: colors.surfaceElevated,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.1,
          shadowRadius: 12,
          elevation: 8,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        }}>
          {/* Image/Gradient Section */}
          {uri ? (
            <ImageBackground 
              source={{ uri }} 
              accessibilityLabel={image_alt || undefined} 
              style={{ 
                width: '100%', 
                aspectRatio: 16/10, 
                justifyContent: 'flex-end' 
              }}
              resizeMode="cover"
            >
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.7)']}
                style={{ padding: 12 }}
              >
                <Typography 
                  variant="bodySm" 
                  style={{ 
                    color: 'white',
                    fontFamily: 'Inter_600SemiBold',
                    fontSize: 14,
                  }} 
                  numberOfLines={2}
                >
                  {title}
                </Typography>
              </LinearGradient>
            </ImageBackground>
          ) : gradient ? (
            <LinearGradient
              colors={gradientColors[gradient]}
              style={{
                width: '100%',
                aspectRatio: 16/10,
                justifyContent: 'center',
                alignItems: 'center',
                padding: 16,
              }}
            >
              <Typography 
                variant="bodySm" 
                style={{ 
                  color: 'white',
                  fontFamily: 'Inter_600SemiBold',
                  textAlign: 'center',
                  fontSize: 14,
                }} 
                numberOfLines={3}
              >
                {title}
              </Typography>
            </LinearGradient>
          ) : (
            <View style={{
              width: '100%',
              aspectRatio: 16/10,
              backgroundColor: colors.primary + '20',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
            }}>
              <View style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.primary + '40',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 8,
              }}>
                <Typography style={{ fontSize: 18 }}>📄</Typography>
              </View>
              <Typography 
                variant="bodyXs" 
                style={{ 
                  color: colors.primary,
                  textAlign: 'center',
                  fontFamily: 'Inter_500Medium',
                }}
              >
                No Image
              </Typography>
            </View>
          )}

          {/* Content Section */}
          <View style={{ padding: 12 }}>
            {!uri && (
              <Typography 
                variant="bodySm" 
                style={{ 
                  color: colors.charcoal,
                  fontFamily: 'Inter_600SemiBold',
                  marginBottom: 8,
                  fontSize: 14,
                }} 
                numberOfLines={2}
              >
                {title}
              </Typography>
            )}
            
            {tags?.length ? (
              <View style={{ 
                flexDirection: 'row', 
                flexWrap: 'wrap', 
                gap: 4,
              }}>
                {tags.slice(0, 2).map(tag => (
                  <View
                    key={tag}
                    style={{
                      backgroundColor: colors.primary + '15',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 12,
                    }}
                  >
                    <Typography 
                      variant="bodyXs" 
                      style={{ 
                        color: colors.primary,
                        fontSize: 11,
                        fontFamily: 'Inter_500Medium',
                      }}
                    >
                      {tag}
                    </Typography>
                  </View>
                ))}
                {tags.length > 2 && (
                  <View
                    style={{
                      backgroundColor: colors.textMuted + '20',
                      paddingHorizontal: 8,
                      paddingVertical: 4,
                      borderRadius: 12,
                    }}
                  >
                    <Typography 
                      variant="bodyXs" 
                      style={{ 
                        color: colors.textMuted,
                        fontSize: 11,
                        fontFamily: 'Inter_500Medium',
                      }}
                    >
                      +{tags.length - 2}
                    </Typography>
                  </View>
                )}
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

export default AnnouncementMiniCard;
