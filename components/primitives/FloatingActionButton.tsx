import React, { useEffect, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface FloatingActionButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  position?: {
    right?: number;
    bottom?: number;
    left?: number;
    top?: number;
  };
}

export function FloatingActionButton({ 
  icon, 
  onPress, 
  position = { right: 20, bottom: 20 } 
}: FloatingActionButtonProps) {
  const { colors } = useThemeTokens();
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = () => {
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setTimeout(pulse, 2000);
      });
    };

    const timer = setTimeout(pulse, 1000);
    return () => clearTimeout(timer);
  }, [scaleAnim]);

  return (
    <Animated.View
      style={{
        position: 'absolute',
        transform: [{ scale: scaleAnim }],
        ...position,
      }}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          transform: [{ scale: pressed ? 0.95 : 1 }],
        })}
      >
        <LinearGradient
          colors={[colors.primary, colors.brandEmphasis]}
          style={{
            width: 56,
            height: 56,
            borderRadius: 28,
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: colors.primary,
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 8,
          }}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <Ionicons name={icon} size={24} color="white" />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}