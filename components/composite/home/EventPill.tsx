import React, { useRef } from 'react';
import { Pressable, Animated, View } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { Skeleton } from '@/components/primitives/Skeleton';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { EVENT_GRADIENTS } from '@/utils/event-colors';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  title: string;
  starts_at: string;
  onPress?: () => void;
  accent?: 'blue' | 'green' | 'yellow' | 'purple';
  loading?: boolean;
}

const gradientColors = {
  blue: EVENT_GRADIENTS[0],
  green: EVENT_GRADIENTS[1],
  yellow: EVENT_GRADIENTS[2],
  purple: EVENT_GRADIENTS[4],
};

export const EventPill: React.FC<Props> = ({ 
  title, 
  starts_at, 
  onPress, 
  accent = 'yellow',
  loading = false 
}) => {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const time = new Date(starts_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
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
      <View style={{ marginRight: 12, minWidth: 150 }}>
        <Skeleton width={150} height={56} className="rounded-full" />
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
        style={{ marginRight: 12, minWidth: 150 }}
      >
        <LinearGradient 
          colors={gradientColors[accent]} 
          start={{ x: 0, y: 0 }} 
          end={{ x: 1, y: 1 }} 
          style={{ 
            paddingHorizontal: 20,
            paddingVertical: 16,
            borderRadius: 28,
            shadowColor: gradientColors[accent][0],
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 6,
          }}
        >
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center',
            marginBottom: 4,
          }}>
            <Ionicons 
              name="calendar-outline" 
              size={16} 
              color="white" 
              style={{ marginRight: 8 }}
            />
            <Typography 
              variant="bodySm" 
              style={{ 
                color: 'white',
                fontFamily: 'Inter_600SemiBold',
                fontSize: 13,
                flex: 1,
              }} 
              numberOfLines={1}
            >
              {title}
            </Typography>
          </View>
          
          <View style={{ 
            flexDirection: 'row', 
            alignItems: 'center',
          }}>
            <Ionicons 
              name="time-outline" 
              size={14} 
              color="rgba(255,255,255,0.8)" 
              style={{ marginRight: 6 }}
            />
            <Typography 
              variant="bodyXs" 
              style={{ 
                color: 'rgba(255,255,255,0.9)',
                fontFamily: 'Inter_500Medium',
                fontSize: 12,
              }}
            >
              {time}
            </Typography>
          </View>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
};

export default EventPill;
