import React from 'react';
import { View, ViewStyle, Animated, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useUnreadCount } from '@/contexts/NotificationContext';

interface NotificationBadgeProps {
  /**
   * Custom unread count (if not using context)
   */
  count?: number;
  
  /**
   * Maximum count to display (shows "99+" if exceeded)
   */
  maxCount?: number;
  
  /**
   * Size variant
   */
  size?: 'small' | 'medium' | 'large';
  
  /**
   * Position when used as overlay
   */
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
  
  /**
   * Custom style
   */
  style?: ViewStyle;
  
  /**
   * Show badge even when count is 0
   */
  showWhenZero?: boolean;
  
  /**
   * Animate changes
   */
  animated?: boolean;
}

export function NotificationBadge({
  count: customCount,
  maxCount = 99,
  size = 'medium',
  position = 'top-right',
  style,
  showWhenZero = false,
  animated = true,
}: NotificationBadgeProps) {
  const { colors } = useThemeTokens();
  const contextCount = useUnreadCount();
  
  // Use custom count if provided, otherwise use context
  const count = customCount !== undefined ? customCount : contextCount;
  
  // Don't render if count is 0 and showWhenZero is false
  if (count === 0 && !showWhenZero) {
    return null;
  }

  // Format display count
  const displayCount = count > maxCount ? `${maxCount}+` : count.toString();
  
  // Get size-specific styles
  const sizeStyles = getSizeStyles(size);
  
  // Get position styles
  const positionStyles = getPositionStyles(position);
  
  // Badge content
  const badgeContent = (
    <View style={[styles.container, sizeStyles.container, positionStyles, style]}>
      <LinearGradient
        colors={[colors.statusError, '#FF6B6B']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, sizeStyles.gradient]}
      >
        <Typography 
          variant={sizeStyles.textVariant}
          style={[styles.text, sizeStyles.text]}
        >
          {displayCount}
        </Typography>
      </LinearGradient>
    </View>
  );

  if (animated) {
    return (
      <Animated.View>
        {badgeContent}
      </Animated.View>
    );
  }

  return badgeContent;
}

/**
 * Hook-based notification badge that automatically shows unread count
 */
export function useNotificationBadge(options?: Omit<NotificationBadgeProps, 'count'>) {
  const count = useUnreadCount();
  
  return {
    count,
    badge: count > 0 ? <NotificationBadge count={count} {...options} /> : null,
    hasNotifications: count > 0,
  };
}

/**
 * Simple notification indicator (just a dot)
 */
export function NotificationDot({
  size = 8,
  color,
  style,
  position = 'top-right',
}: {
  size?: number;
  color?: string;
  style?: ViewStyle;
  position?: NotificationBadgeProps['position'];
}) {
  const { colors } = useThemeTokens();
  const count = useUnreadCount();
  
  if (count === 0) return null;
  
  const positionStyles = getPositionStyles(position);
  
  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color || colors.statusError,
        },
        positionStyles,
        style,
      ]}
    />
  );
}

// Helper functions
function getSizeStyles(size: NotificationBadgeProps['size']) {
  switch (size) {
    case 'small':
      return {
        container: { minWidth: 16, height: 16 },
        gradient: { borderRadius: 8, paddingHorizontal: 4, paddingVertical: 1 },
        text: { fontSize: 10, lineHeight: 12 },
        textVariant: 'bodyXs' as const,
      };
    case 'large':
      return {
        container: { minWidth: 28, height: 28 },
        gradient: { borderRadius: 14, paddingHorizontal: 8, paddingVertical: 4 },
        text: { fontSize: 14, lineHeight: 16 },
        textVariant: 'bodySm' as const,
      };
    default: // medium
      return {
        container: { minWidth: 20, height: 20 },
        gradient: { borderRadius: 10, paddingHorizontal: 6, paddingVertical: 2 },
        text: { fontSize: 12, lineHeight: 14 },
        textVariant: 'bodyXs' as const,
      };
  }
}

function getPositionStyles(position: NotificationBadgeProps['position']) {
  const offset = 2;
  
  switch (position) {
    case 'top-left':
      return { position: 'absolute' as const, top: -offset, left: -offset };
    case 'bottom-right':
      return { position: 'absolute' as const, bottom: -offset, right: -offset };
    case 'bottom-left':
      return { position: 'absolute' as const, bottom: -offset, left: -offset };
    default: // top-right
      return { position: 'absolute' as const, top: -offset, right: -offset };
  }
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  gradient: {
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default NotificationBadge;