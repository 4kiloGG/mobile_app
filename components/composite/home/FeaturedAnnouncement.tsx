import React, { useRef } from 'react';
import { View, Pressable, ImageBackground, Animated } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Skeleton from '@/components/primitives/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { AnnouncementSummary } from '@/services/announcements/announcements';

interface FeaturedAnnouncementProps {
  announcement?: AnnouncementSummary;
  loading: boolean;
  onPress: (id: string) => void;
}

export const FeaturedAnnouncement: React.FC<FeaturedAnnouncementProps> = ({
  announcement,
  loading,
  onPress
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;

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

  return (
    <View style={{ marginBottom: 32, paddingHorizontal: 20 }}>
      <View style={{ 
        flexDirection: 'row', 
        alignItems: 'center', 
        marginBottom: 16 
      }}>
        <View style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: colors.primary + '20',
          alignItems: 'center',
          justifyContent: 'center',
          marginRight: 12,
        }}>
          <Typography style={{ fontSize: 18 }}>📢</Typography>
        </View>
        <Typography 
          variant="headingSm" 
          style={{ 
            color: colors.charcoal,
            fontFamily: 'Inter_700Bold',
            flex: 1,
          }}
        >
          Featured Announcement
        </Typography>
      </View>

      {loading && !announcement && (
        <Skeleton height={200} className="rounded-[20px]" />
      )}
      
      {announcement && (
        <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
          <Pressable 
            accessibilityRole="button" 
            onPress={() => onPress(announcement.id)}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={{
              borderRadius: 20,
              overflow: 'hidden',
              // Shows when there is no image. Without it the shadow is drawn inside the card.
              backgroundColor: colors.forest,
              shadowColor: colors.primary,
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 20,
              elevation: 12,
              borderWidth: 1,
              borderColor: colors.borderSubtle,
            }}
          >
            <ImageBackground 
              source={{ uri: announcement.image_url || announcement.image_path || undefined }} 
              style={{ 
                width: '100%', 
                aspectRatio: 16/9, 
                justifyContent: 'flex-end' 
              }} 
              resizeMode="cover"
            >
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.7)']}
                style={{ 
                  padding: 20,
                  paddingTop: 40,
                }}
              >
                <Typography 
                  variant="headingSm" 
                  style={{ 
                    color: 'white',
                    fontFamily: 'Inter_700Bold',
                    marginBottom: 8,
                    fontSize: 20,
                    textShadowColor: 'rgba(0,0,0,0.5)',
                    textShadowOffset: { width: 0, height: 1 },
                    textShadowRadius: 3,
                  }} 
                  numberOfLines={2}
                >
                  {announcement.title}
                </Typography>
                <View style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255,255,255,0.2)',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 20,
                  alignSelf: 'flex-start',
                }}>
                  <Typography 
                    variant="bodyXs" 
                    style={{ 
                      color: 'white',
                      fontSize: 12,
                      fontFamily: 'Inter_500Medium',
                    }}
                  >
                    📖 Tap to read more
                  </Typography>
                </View>
              </LinearGradient>
            </ImageBackground>
          </Pressable>
        </Animated.View>
      )}
      
      {!loading && !announcement && (
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 24,
          alignItems: 'center',
          borderWidth: 1,
          borderColor: colors.borderSubtle,
          borderStyle: 'dashed',
        }}>
          <View style={{
            width: 60,
            height: 60,
            borderRadius: 30,
            backgroundColor: colors.primary + '20',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 12,
          }}>
            <Typography style={{ fontSize: 24 }}>📢</Typography>
          </View>
          <Typography 
            variant="headingSm" 
            style={{ 
              color: colors.charcoal,
              textAlign: 'center',
              marginBottom: 8,
              fontFamily: 'Inter_600SemiBold',
              fontSize: 16,
            }}
          >
            No Featured Announcements
          </Typography>
          <Typography 
            variant="bodySmMuted" 
            style={{ 
              color: colors.textMuted,
              textAlign: 'center',
              lineHeight: 20,
            }}
          >
            Stay tuned for important updates and announcements!
          </Typography>
        </View>
      )}
    </View>
  );
};

export default FeaturedAnnouncement;