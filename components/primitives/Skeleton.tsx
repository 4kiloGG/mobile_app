import React, { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, View, ViewStyle } from 'react-native';

import { useThemeTokens } from '@/contexts/ThemeContext';

interface SkeletonProps {
  height?: number;
  width?: number | `${number}%`;
  className?: string;
  rounded?: boolean;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  height = 16,
  width = '100%',
  rounded = true,
  className,
  style,
}) => {
  const { colors, radii } = useThemeTokens();
  const opacity = useRef(new Animated.Value(0.65)).current;

  useEffect(() => {
    let active = true;
    let loop: Animated.CompositeAnimation | null = null;
    Promise.resolve(AccessibilityInfo?.isReduceMotionEnabled?.())
      .then(reduced => {
        if (!active || reduced) return;
        loop = Animated.loop(
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.4, duration: 650, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.85, duration: 650, useNativeDriver: true }),
          ]),
        );
        loop.start();
      })
      .catch(() => {});
    return () => {
      active = false;
      loop?.stop();
    };
  }, [opacity]);

  return (
    <View
      className={className}
      style={[
        {
          height,
          width,
          overflow: 'hidden',
          borderRadius: rounded ? (radii?.sm ?? 6) : 0,
        },
        style,
      ]}
    >
      <Animated.View
        style={{
          flex: 1,
          opacity,
          backgroundColor: colors.borderSubtle,
        }}
      />
    </View>
  );
};

export const CardSkeleton: React.FC<{ lines?: number }> = ({ lines = 2 }) => {
  const { colors, radii } = useThemeTokens();
  return (
    <View
      style={{
        backgroundColor: colors.surfaceElevated,
        borderColor: colors.borderSubtle,
        borderWidth: 1,
        borderRadius: radii?.md ?? 12,
        padding: 16,
        gap: 10,
      }}
    >
      <Skeleton height={16} width="55%" />
      {Array.from({ length: lines }).map((_, idx) => (
        <Skeleton
          key={idx}
          height={12}
          width={idx === lines - 1 ? '75%' : '100%'}
        />
      ))}
    </View>
  );
};

export const ListSkeleton: React.FC<{ count?: number; gap?: number }> = ({
  count = 4,
  gap = 12,
}) => (
  <View
    accessibilityRole="progressbar"
    accessibilityLabel="Loading"
    style={{ gap }}
  >
    {Array.from({ length: count }).map((_, idx) => (
      <CardSkeleton key={idx} />
    ))}
  </View>
);

export default Skeleton;
