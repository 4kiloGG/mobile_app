import React, { useEffect, useRef } from 'react';
import { View, TouchableOpacity, StyleSheet, Animated, LayoutChangeEvent } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Feather } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Fancy pill-style floating tab bar with elevated center action button
export default function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { isAdmin } = useAuth();
  const insets = useSafeAreaInsets();
  const { colors, mode } = useThemeTokens();
  const activeColor = colors.brandEmphasis;
  const inactiveColor = colors.textSubtle;
  const positions = useRef<number[]>([]);
  const translate = useRef(new Animated.Value(0)).current;
  const progress = useRef<Animated.Value[]>([]);

  // Ensure progress array matches route count
  if (progress.current.length !== state.routes.length) {
    progress.current = state.routes.map((_, i) => progress.current[i] || new Animated.Value(state.index === i ? 1 : 0));
  }

  // Animate on index change
  useEffect(() => {
    const target = positions.current[state.index] || 0;
    Animated.spring(translate, { toValue: target, useNativeDriver: true, friction: 6, tension: 140 }).start();
    // Animate scale/offset progress values
    progress.current.forEach((val, i) => {
      Animated.spring(val, { toValue: state.index === i ? 1 : 0, useNativeDriver: true, friction: 6, tension: 140 }).start();
    });
  }, [state.index, translate]);

  const onLayoutTab = (e: LayoutChangeEvent, idx: number) => {
    const { x, width } = e.nativeEvent.layout;
    positions.current[idx] = x + width / 2; // center
  if (idx === state.index) translate.setValue(positions.current[idx]);
  };

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { paddingBottom: (insets.bottom || 8) }]}>      
      <View style={[styles.pill, { backgroundColor: colors.surfaceTranslucent, borderColor: colors.borderSubtle, shadowColor: colors.shadowTint }]}>
        {/* Floating highlight circle */}
        {positions.current.length === state.routes.length && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floating,
              {
                transform: [
                  { translateX: Animated.add(translate, new Animated.Value(-28)) },
                ],
              },
            ]}
          />
        )}
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;
          const isFocused = state.index === index;

          let icon: any = (options as any).tabBarIconName;
          if (!icon) {
            const lower = label?.toString().toLowerCase();
            if (/home/.test(lower)) icon = 'home';
            else if (/announce/.test(lower)) icon = 'bell';
            else if (/event/.test(lower)) icon = 'calendar';
            else if (/community/.test(lower)) icon = 'users';
            else if (/hub|profile/.test(lower)) icon = 'user';
            else icon = 'circle';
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
          const color = isFocused ? colors.primaryContrast : inactiveColor;
          const p = progress.current[index];
          const scale = p.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] });

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              // Removed unsupported tabBarTestID
              onPress={onPress}
              onLongPress={onLongPress}
              style={btnStyle}
              activeOpacity={0.85}
              onLayout={(e) => onLayoutTab(e, index)}
            >
              <Animated.View style={{ transform: [{ scale }] }}>
                <Feather name={icon} size={22} color={color} />
              </Animated.View>
            </TouchableOpacity>
          );
        })}
        {isAdmin && (
          <TouchableOpacity
            key="__admin_tab__"
            accessibilityRole="button"
            accessibilityLabel="Admin"
            onPress={() => navigation.navigate('(admin)' as never)}
            style={styles.tabButton}
            activeOpacity={0.85}
          >
            <Feather name="shield" size={22} color={inactiveColor} />
          </TouchableOpacity>
        )}
      </View>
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
    borderRadius: 40,
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 18,
    elevation: 12,
    borderWidth: 1,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 6,
    width: 44,
    height: 44,
  },
  floating: {
    position: 'absolute',
    top: 4,
    width: 56,
    height: 56,
    borderRadius: 28,
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 14,
    elevation: 14,
  },
});
