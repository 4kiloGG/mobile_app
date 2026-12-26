import React, { useRef } from 'react';
import { View, Pressable, Animated } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { Skeleton } from '@/components/primitives/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { formatRelativeTime } from '@/utils/relative-time';

interface Props {
  title: string;
  starts_at: string;
  location?: string;
  description?: string;
  onPress: () => void;
  loading?: boolean;
  /** From the API (`attended`): whether the signed-in student checked in to this event. */
  attended?: boolean;
}

const gradientColors = [
  ['#667eea', '#764ba2'] as const,
  ['#11998e', '#38ef7d'] as const,
  ['#fdc830', '#f37335'] as const,
  ['#a8edea', '#fed6e3'] as const,
  ['#4facfe', '#00f2fe'] as const,
  ['#43e97b', '#38f9d7'] as const,
];

export const EnhancedEventCard: React.FC<Props> = ({
  title,
  starts_at,
  location,
  description,
  onPress,
  loading = false,
  attended = false,
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  
  // Use title hash to consistently assign colors
  const colorIndex = Math.abs(title.charCodeAt(0) + title.length) % gradientColors.length;
  const gradientColor = gradientColors[colorIndex];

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
        borderRadius: 16,
        marginBottom: 16,
        marginHorizontal: 20,
        overflow: 'hidden',
      }}>
        <Skeleton width="100%" height={100} className="mb-3" />
        <View style={{ padding: 16 }}>
          <Skeleton width="80%" height={18} className="rounded mb-3" />
          <Skeleton width="60%" height={14} className="rounded mb-2" />
          <Skeleton width="90%" height={12} className="rounded" />
        </View>
      </View>
    );
  }

  const eventDate = new Date(starts_at);
  const day = eventDate.getDate().toString().padStart(2, '0');
  const month = eventDate.toLocaleString('default', { month: 'short' });
  const time = eventDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 16,
          marginBottom: 16,
          marginHorizontal: 20,
          shadowColor: gradientColor[0],
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 12,
          elevation: 8,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
          overflow: 'hidden',
        }}
      >
        <View style={{ flexDirection: 'row' }}>
          {/* Date Badge */}
          <LinearGradient
            colors={gradientColor}
            style={{
              width: 80,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 16,
            }}
          >
            <Typography
              style={{
                color: 'white',
                fontSize: 24,
                fontFamily: 'Inter_700Bold',
                marginBottom: 4,
              }}
            >
              {day}
            </Typography>
            <Typography
              style={{
                color: 'rgba(255,255,255,0.9)',
                fontSize: 12,
                fontFamily: 'Inter_600SemiBold',
                textTransform: 'uppercase',
              }}
            >
              {month}
            </Typography>
          </LinearGradient>

          {/* Content */}
          <View style={{ flex: 1, padding: 16 }}>
            <Typography
              variant="body"
              style={{
                color: colors.charcoal,
                fontFamily: 'Inter_700Bold',
                fontSize: 16,
                marginBottom: 8,
              }}
              numberOfLines={2}
            >
              {title}
            </Typography>

            {/* Time and Location */}
            <View style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                <Ionicons name="time-outline" size={14} color={colors.textMuted} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.textMuted,
                    marginLeft: 6,
                    fontFamily: 'Inter_500Medium',
                  }}
                >
                  {formatRelativeTime(starts_at)} • {time}
                </Typography>
              </View>

              {location && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="location-outline" size={14} color={colors.textMuted} />
                  <Typography
                    variant="bodyXs"
                    style={{
                      color: colors.textMuted,
                      marginLeft: 6,
                      fontFamily: 'Inter_500Medium',
                      flex: 1,
                    }}
                    numberOfLines={1}
                  >
                    {location}
                  </Typography>
                </View>
              )}
            </View>

            {/* Description */}
            {description && (
              <Typography
                variant="bodySm"
                style={{
                  color: colors.textMuted,
                  lineHeight: 18,
                  fontFamily: 'Inter_400Regular',
                }}
                numberOfLines={2}
              >
                {description}
              </Typography>
            )}

            {attended && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
                <Ionicons name="checkmark-circle" size={14} color={colors.accentGreen} />
                <Typography
                  variant="bodyXs"
                  style={{
                    color: colors.accentGreen,
                    marginLeft: 6,
                    fontFamily: 'Inter_600SemiBold',
                  }}
                >
                  Attended
                </Typography>
              </View>
            )}

            {/* Action Indicator */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              marginTop: 8,
              paddingTop: 8,
              borderTopWidth: 1,
              borderTopColor: colors.borderSubtle,
            }}>
              <Typography
                variant="bodyXs"
                style={{
                  color: gradientColor[0],
                  fontFamily: 'Inter_600SemiBold',
                  flex: 1,
                }}
              >
                Tap to view details
              </Typography>
              <Ionicons 
                name="chevron-forward" 
                size={16} 
                color={gradientColor[0]} 
              />
            </View>
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
};

export default EnhancedEventCard;