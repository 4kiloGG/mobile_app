import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, LayoutChangeEvent } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { NotificationBadge } from '@/components/primitives/NotificationBadge';

// Enhanced Duolingo-style animated tab bar with floating highlight
export default function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { isAdmin } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, mode } = useThemeTokens();
  const activeColor = colors.surface;
  const inactiveColor = colors.textSubtle;
  const positions = useRef<number[]>([]);
  const translate = useRef(new Animated.Value(0)).current;
  const progress = useRef<Animated.Value[]>([]);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Ensure progress array matches route count
  if (progress.current.length !== state.routes.length) {
    progress.current = state.routes.map((_, i) => progress.current[i] || new Animated.Value(state.index === i ? 1 : 0));
  }

  // Animate on index change with enhanced spring physics
  useEffect(() => {
    const target = positions.current[state.index] || 0;
    Animated.spring(translate, { 
      toValue: target, 
      useNativeDriver: true, 
      friction: 4, 
      tension: 120,
      velocity: 2,
    }).start();
    
    // Animate scale/offset progress values with staggered timing
    progress.current.forEach((val, i) => {
      Animated.spring(val, { 
        toValue: state.index === i ? 1 : 0, 
        useNativeDriver: true, 
        friction: 5, 
        tension: 150,
        delay: Math.abs(state.index - i) * 50, // Stagger based on distance from active
      }).start();
    });

    // Subtle scale bounce on tab change
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 1.05,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, [state.index, translate]);

  const onLayoutTab = (e: LayoutChangeEvent, idx: number) => {
    const { x, width } = e.nativeEvent.layout;
    positions.current[idx] = x + width / 2; // center
  if (idx === state.index) translate.setValue(positions.current[idx]);
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: (insets.bottom || 8) }]}>      
      <Animated.View 
        style={[
          styles.pill, 
          { 
            backgroundColor: colors.surfaceElevated, 
            borderColor: colors.borderSubtle, 
            shadowColor: colors.shadowTint,
            transform: [{ scale: scaleAnim }],
          }
        ]}
      >
        {/* Enhanced floating highlight with gradient */}
        {positions.current.length === state.routes.length && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floating,
              {
                transform: [
                  { translateX: Animated.add(translate, new Animated.Value(-28)) },
                  { scale: scaleAnim }
                ],
              },
            ]}
          >
            <LinearGradient
              colors={[colors.primary, colors.brandEmphasis]}
              style={{
                width: '100%',
                height: '100%',
                borderRadius: 28,
              }}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            />
          </Animated.View>
        )}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;
          const isFocused = state.index === index;

          let icon: keyof typeof Ionicons.glyphMap = (options as any).tabBarIconName;
          if (!icon) {
            const lower = label?.toString().toLowerCase();
            if (/home/.test(lower)) icon = 'home';
            else if (/announce/.test(lower)) icon = 'megaphone';
            else if (/notification/.test(lower)) icon = 'notifications';
            else if (/event/.test(lower)) icon = 'calendar';
            else if (/community/.test(lower)) icon = 'people';
            else if (/hub|profile/.test(lower)) icon = 'person';
            else if (/more/.test(lower)) icon = 'ellipsis-horizontal';
            else icon = 'ellipse';
          }

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

            const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          const btnStyle = [styles.tabButton];
          const color = isFocused ? activeColor : inactiveColor;
          const p = progress.current[index];
          const scale = p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });
          const iconScale = p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.2] });
          const bounce = p.interpolate({ inputRange: [0, 1], outputRange: [0, -2] });

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
              style={btnStyle}
              activeOpacity={0.7}
              onLayout={(e) => onLayoutTab(e, index)}
            >
              <Animated.View 
                style={{ 
                  transform: [
                    { scale }, 
                    { translateY: bounce }
                  ],
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Animated.View style={{ transform: [{ scale: iconScale }] }}>
                  <Ionicons name={icon} size={24} color={color} />
                  {/* Notification badge for notifications tab */}
                  {route.name === 'notifications' && (
                    <NotificationBadge 
                      size="small" 
                      position="top-right"
                      style={{ position: 'absolute', top: -4, right: -4 }}
                    />
                  )}
                </Animated.View>
                
                {/* Active indicator dot */}
                {isFocused && (
                  <Animated.View
                    style={{
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: activeColor,
                      marginTop: 4,
                      opacity: p,
                    }}
                  />
                )}
              </Animated.View>
            </TouchableOpacity>
          );
        })}
        {isAdmin && (
          <TouchableOpacity
            key="admin_tab"
            accessibilityRole="button"
            accessibilityLabel="Admin"
            onPress={() => {
              console.log('Admin tab clicked, navigating to /(admin)');
              // Use href to force a full navigation reset
              router.push('/(admin)' as any);
            }}
            style={styles.tabButton}
            activeOpacity={0.7}
          >
            <View style={{
              backgroundColor: colors.statusError + '20',
              borderRadius: 16,
              padding: 8,
            }}>
              <Ionicons name="shield-checkmark" size={20} color={colors.statusError} />
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    borderRadius: 32,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 25,
    elevation: 20,
    borderWidth: 1,
    minHeight: 72,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 4,
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  floating: {
    position: 'absolute',
    top: 6,
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 20,
    elevation: 18,
    overflow: 'hidden',
  },
});