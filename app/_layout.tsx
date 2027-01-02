import FontAwesome from '@expo/vector-icons/FontAwesome';
import React from 'react';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { AuthContext, AuthProvider } from '../contexts/AuthContext';
import { KeyboardSpace } from '../components/navigation/KeyboardSpace';
import { ThemeProvider as AppThemeProvider, useThemeTokens } from '../contexts/ThemeContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import { ExpoNotificationProvider } from '../contexts/ExpoNotificationContext';
import { ToastProvider } from '../components/primitives/Toast';
import { useAuthGate } from '../hooks/useAuthGate';
import "../global.css";
import { QueryClientProvider } from '@tanstack/react-query';
import { getQueryClient } from '@/services/cache/queryClient';

// font imports
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter'
import { Sora_600SemiBold, Sora_700Bold } from '@expo-google-fonts/sora'

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
    // Inter weights
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    // Sora weights
    Sora_600SemiBold,
    Sora_700Bold,
    ...FontAwesome.font,
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) {
    return null;
  }

  const queryClient = getQueryClient();

  return (
    <AuthProvider>
      <AppThemeProvider>
        <NotificationProvider>
          <ExpoNotificationProvider>
            <ToastProvider>
              <QueryClientProvider client={queryClient}>
                <RootLayoutNav />
              </QueryClientProvider>
            </ToastProvider>
          </ExpoNotificationProvider>
        </NotificationProvider>
      </AppThemeProvider>
    </AuthProvider>
  );
}



import { useAuth } from '@/contexts/AuthContext';
import { Animated, Easing, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import AppLoader from '@/components/primitives/AppLoader';

function RootLayoutNav() {
  // Central guard handles all routing decisions including welcome screen exposure
  useAuthGate();
  const { loading, status, isAuthenticated, profileError, retryProfile, signOut } = useAuth();
  // Paths drop group names, so Home and the welcome screen are both '/'. Segments tell them apart.
  const [group] = useSegments() as string[];
  const { colors, mode } = useThemeTokens();
  const fade = React.useRef(new Animated.Value(0)).current;

  const shouldGate = React.useMemo(() => {
    if (loading) return true;
    const onAuthStack = group === '(auth)';
    const onMainStack = group === '(main)';
    const onRoot = group === undefined;
    if (status === 'authenticated') {
      if (onAuthStack || onRoot) return true;
      // Prevent flicker when redirecting away from auth before router updates
      if (!isAuthenticated) return true;
    }
    if (status === 'unauthenticated' && onMainStack) {
      return true;
    }
    return false;
  }, [loading, group, status, isAuthenticated]);

  // What shows behind a screen: between screens, and while the keyboard moves.
  const navigationTheme = React.useMemo(
    () => ({ ...DefaultTheme, dark: mode === 'dark', colors: { ...DefaultTheme.colors, background: colors.bg } }),
    [mode, colors.bg],
  );

  // The splash stays until we know where the person belongs, or the welcome screen shows first to people
  // who are signed in. On a slow connection the loader takes over after a few seconds.
  const readyToShow = !shouldGate || Boolean(profileError);
  React.useEffect(() => {
    const timer = setTimeout(() => void SplashScreen.hideAsync(), readyToShow ? 0 : 3000);
    return () => clearTimeout(timer);
  }, [readyToShow]);
  
  React.useEffect(() => {
    if (shouldGate) {
      Animated.timing(fade, { 
        toValue: 1, 
        duration: 300, 
        easing: Easing.out(Easing.cubic), 
        useNativeDriver: true 
      }).start();
    } else {
      Animated.timing(fade, { 
        toValue: 0, 
        duration: 300, 
        easing: Easing.in(Easing.cubic), 
        useNativeDriver: true 
      }).start();
    }
  }, [shouldGate, fade]);
  
  return (
    <ThemeProvider value={navigationTheme}>
      {/* Icons that show on the theme's background. Screens with a dark top render LightStatusBar. */}
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} />
      {shouldGate && (
        <Animated.View
          pointerEvents="auto"
          // Covers the screen behind it. With no size, the welcome screen shows through instead.
          style={[StyleSheet.absoluteFill, { zIndex: 50, opacity: fade }]}
        >
          {profileError && status === 'initializing' ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: colors.bg }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.charcoal, textAlign: 'center' }}>
                Couldn&apos;t load your profile
              </Text>
              <Text style={{ fontSize: 14, color: colors.textMuted, textAlign: 'center' }}>{profileError}</Text>
              <Pressable
                onPress={() => void retryProfile()}
                style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, backgroundColor: colors.primary }}
              >
                <Text style={{ color: colors.primaryContrast, fontWeight: '600' }}>Retry</Text>
              </Pressable>
              <Pressable
                onPress={() => void signOut()}
                style={{ paddingHorizontal: 20, paddingVertical: 10 }}
              >
                <Text style={{ color: colors.textMuted, fontWeight: '600' }}>Sign Out</Text>
              </Pressable>
            </View>
          ) : (
            <AppLoader />
          )}
        </Animated.View>
      )}
      <KeyboardSpace>
        <Stack screenOptions={{ headerShown: false }}>
          {/**
           * Note: Do not declare group routes like (auth), (onboarding), or (admin) here.
           * Expo Router flattens group segments and they are not navigable by themselves.
           * Declaring non-existent children can cause "No route named '(group)' exists" errors.
           * Leaving the Stack empty allows Expo Router to auto-register leaf screens.
           */}
        </Stack>
      </KeyboardSpace>
    </ThemeProvider>
  );
}