import React, { useRef, useEffect } from 'react';
import { Pressable, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface AnimatedFloatingButtonProps {
  onPress: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  colors: {
    primary: string;
    surface: string;
  };
}

export default function AnimatedFloatingButton({ onPress, icon, colors }: AnimatedFloatingButtonProps) {
  const insets = useSafeAreaInsets();
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let anim: Animated.CompositeAnimation | null = null;

    const heartbeat = () => {
      if (cancelled) return;
      anim = Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]);
      anim.start(({ finished }) => {
        if (!finished || cancelled) return;
        timer = setTimeout(heartbeat, 2000);
      });
    };

    heartbeat();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      anim?.stop();
    };
  }, [pulseAnim]);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        position: 'absolute',
        right: 24,
        bottom: insets.bottom + 90, // Position above bottom tab bar
        transform: [
          { scale: Animated.multiply(scaleAnim, pulseAnim) }
        ],
      }}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          backgroundColor: colors.primary,
          borderRadius: 28,
          width: 56,
          height: 56,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 12,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.4,
          shadowRadius: 16,
        }}
      >
        <Ionicons name={icon} size={24} color={colors.surface} />
        
        {/* Animated ring effect */}
        <Animated.View
          style={{
            position: 'absolute',
            width: 56,
            height: 56,
            borderRadius: 28,
            borderWidth: 2,
            borderColor: colors.primary + '40',
            transform: [{ scale: pulseAnim }],
            opacity: Animated.subtract(2, pulseAnim), // Inverse opacity for ring effect
          }}
        />
      </Pressable>
    </Animated.View>
  );
}