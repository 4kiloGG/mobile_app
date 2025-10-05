import React, { useRef } from 'react';
import { View, Pressable, ImageBackground, Animated } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { Skeleton } from '@/components/primitives/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { formatRelative } from '@/utils/relative-time';

interface Props {
  title: string;
  created_at: string;
  image_url?: string;
  image_path?: string;
  image_alt?: string;
  tags?: string[];
  onPress: () => void;
  loading?: boolean;
  featured?: boolean;
}

export const EnhancedAnnouncementCard: React.FC<Props> = ({
  title,
  created_at,
  image_url,
  image_path,
  image_alt,
  tags = [],
  onPress,
  loading = false,
  featured = false,
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const uri = image_url || image_path || undefined;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.98,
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
      <View style={{
        backgroundColor: colors.surfaceElevated,
        borderRadius: featured ? 20 : 16,
        marginBottom: 16,
        marginHorizontal: featured ? 0 : 20,
        overflow: 'hidden',
      }}>
        <Skeleton 
          width="100%" 
          height={featured ? 200 : 120} 
          className="mb-3" 
        />
        <View style={{ padding: 16 }}>
          <Skeleton width="80%" height={18} className="rounded mb-3" />
          <Skeleton width="60%" height={14} className="rounded mb-2" />
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
            <Skeleton width={60} height={24} className="rounded-full" />
            <Skeleton width={80} height={24} className="rounded-full" />
          </View>
        </View>
      </View>
    );
  }

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: featured ? 20 : 16,
          marginBottom: 16,
          marginHorizontal: featured ? 0 : 20,
          shadowColor: featured ? colors.primary : colors.shadowTint,
          shadowOffset: { width: 0, height: featured ? 8 : 4 },
          shadowOpacity: featured ? 0.2 : 0.1,
          shadowRadius: featured ? 20 : 12,
          elevation: featured ? 12 : 8,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
          overflow: 'hidden',
        }}
      >
        {/* Image Section */}
        {uri ? (
          <ImageBackground
            source={{ uri }}
            accessibilityLabel={image_alt}
            style={{
              width: '100%',
              height: featured ? 200 : 120,
              justifyContent: 'flex-end',
            }}
            resizeMode="cover"
          >
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
              style={{
                padding: 16,
                paddingTop: featured ? 40 : 20,
              }}
            >
              {featured && (
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                  alignSelf: 'flex-start',
                  marginBottom: 12,
                }}>
                  <Ionicons name="star" size={14} color="gold" style={{ marginRight: 6 }} />
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: 'white',
                      fontFamily: 'Inter_600SemiBold',
                      fontSize: 11,
                    }}
                  >
                    FEATURED
                  </Typography>
                </View>
              )}
              
              <Typography
                variant={featured ? "headingSm" : "body"}
                style={{
                  color: 'white',
                  fontFamily: 'Inter_700Bold',
                  fontSize: featured ? 20 : 16,
                  marginBottom: 6,
                  textShadowColor: 'rgba(0,0,0,0.5)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 3,
                }}
                numberOfLines={featured ? 3 : 2}
              >
                {title}
              </Typography>
              
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.9)" />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: 'rgba(255,255,255,0.9)',
                    marginLeft: 6,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatRelative(created_at)}
                </Typography>
              </View>
            </LinearGradient>
          </ImageBackground>
        ) : (
          <View style={{
            width: '100%',
            height: featured ? 200 : 120,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <View style={{
              width: featured ? 60 : 48,
              height: featured ? 60 : 48,
              borderRadius: featured ? 30 : 24,
              backgroundColor: colors.primary + '40',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: 12,
            }}>
              <Typography style={{ fontSize: featured ? 24 : 20 }}>📢</Typography>
            </View>
            <Typography
              variant="bodyXs"
              style={{
                color: colors.primary,
                fontFamily: 'Inter_600SemiBold',
              }}
            >
              Announcement
            </Typography>
          </View>
        )}

        {/* Content Section */}
        <View style={{ padding: 16 }}>
          {!uri && (
            <>
              <Typography
                variant={featured ? "headingSm" : "body"}
                style={{
                  color: colors.charcoal,
                  fontFamily: 'Inter_700Bold',
                  fontSize: featured ? 18 : 16,
                  marginBottom: 8,
                }}
                numberOfLines={featured ? 3 : 2}
              >
                {title}
              </Typography>
              
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
                <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    marginLeft: 6,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatRelative(created_at)}
                </Typography>
              </View>
            </>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <View style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              gap: 8,
            }}>
              {tags.slice(0, featured ? 4 : 3).map(tag => (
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
                      fontSize: 11,
                      fontFamily: 'Inter_600SemiBold',
                    }}
                  >
                    {tag}
                  </Typography>
                </View>
              ))}
              {tags.length > (featured ? 4 : 3) && (
                <View
                  style={{
                    backgroundColor: colors.textMuted + '20',
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 16,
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
                    +{tags.length - (featured ? 4 : 3)}
                  </Typography>
                </View>
              )}
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

export default EnhancedAnnouncementCard;