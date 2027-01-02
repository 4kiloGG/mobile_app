import React, { useMemo } from 'react';
import { Platform, StyleSheet, TouchableOpacity, View } from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { CommonActions } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { NotificationBadge } from '@/components/primitives/NotificationBadge';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';

const PRIMARY_TABS: Record<
  string,
  { label: string; icon: keyof typeof Ionicons.glyphMap; iconFocused: keyof typeof Ionicons.glyphMap }
> = {
  index: { label: 'Home', icon: 'home-outline', iconFocused: 'home' },
  events: { label: 'Events', icon: 'calendar-outline', iconFocused: 'calendar' },
  community: { label: 'Community', icon: 'people-outline', iconFocused: 'people' },
  hub: { label: 'Hub', icon: 'person-outline', iconFocused: 'person' },
  more: { label: 'More', icon: 'grid-outline', iconFocused: 'grid' },
};

const TAB_ORDER = ['index', 'events', 'community', 'hub', 'more'];

/** Focused, accessible 5-tab bottom navigation bar. Secondary sections live under Home & More. */
export default function MainTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, mode } = useThemeTokens();
  const keyboardOpen = useKeyboardOpen();

  const visibleRoutes = useMemo(() => {
    const allowed = state.routes.filter(route => route.name in PRIMARY_TABS);
    return allowed.sort((a, b) => TAB_ORDER.indexOf(a.name) - TAB_ORDER.indexOf(b.name));
  }, [state.routes]);

  const focusedRoute = state.routes[state.index];
  const activeRouteKey = focusedRoute?.key;
  const activePillBg = mode === 'dark' ? 'rgba(205, 204, 128, 0.18)' : 'rgba(3, 41, 31, 0.10)';

  // On Android the screen ends at the keyboard, so the bar would sit on top of it and take the form's space.
  if (keyboardOpen && Platform.OS === 'android') return null;

  return (
    <View
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          backgroundColor: colors.bg,
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderSubtle,
            shadowColor: colors.shadowTint,
          },
        ]}
      >
        {visibleRoutes.map(route => {
          const { options } = descriptors[route.key];
          const meta = PRIMARY_TABS[route.name];
          const isFocused = route.key === activeRouteKey;
          const label = options.tabBarAccessibilityLabel || meta.label;
          const tint = isFocused ? colors.primary : colors.textMuted;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            // Opened at an inner screen (Home links straight to Hub screens), a tab has no main screen
            // behind it, so tapping it would never reach one. Put the main screen back.
            const stack = route.state;
            if (stack?.key && stack.routes[0]?.name !== 'index') {
              navigation.dispatch({
                ...CommonActions.reset({ index: 0, routes: [{ name: 'index' }] }),
                target: stack.key,
              });
            }
            if (route.name === 'more') {
              router.navigate('/(main)/more' as any);
              return;
            }
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          const onLongPress = () => {
            navigation.emit({ type: 'tabLongPress', target: route.key });
          };

          return (
            <TouchableOpacity
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isFocused }}
              onPress={onPress}
              onLongPress={onLongPress}
              activeOpacity={0.75}
              style={styles.tabButton}
            >
              <View style={styles.iconWrap}>
                {/* A shape of its own: Android draws a background that is added later without the round corners. */}
                {isFocused ? <View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: activePillBg }]} /> : null}
                <Ionicons name={isFocused ? meta.iconFocused : meta.icon} size={22} color={tint} />
                {route.name === 'more' ? (
                  <NotificationBadge
                    size="small"
                    position="top-right"
                    style={styles.badge}
                  />
                ) : null}
              </View>
              <Typography
                variant="bodyXs"
                numberOfLines={1}
                style={{
                  color: tint,
                  fontFamily: isFocused ? 'Inter_600SemiBold' : 'Inter_500Medium',
                  fontSize: 11,
                  lineHeight: 14,
                  marginTop: 2,
                }}
              >
                {meta.label}
              </Typography>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    paddingTop: 4,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bar: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 520,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    minHeight: 62,
    shadowOpacity: 0.14,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 16,
    elevation: 12,
  },
  tabButton: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingVertical: 4,
  },
  iconWrap: {
    minWidth: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: 2,
  },
});
