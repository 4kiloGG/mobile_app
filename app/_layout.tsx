import FontAwesome from '@expo/vector-icons/FontAwesome';
import React from 'react';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { AuthContext, AuthProvider } from '../contexts/AuthContext';
import { NotificationPreferencesProvider } from '@/contexts/NotificationPreferencesContext';
import { ThemeProvider as AppThemeProvider } from '../contexts/ThemeContext';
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

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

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

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  const queryClient = getQueryClient();

  return (
    <AuthProvider>
      <AppThemeProvider>
       <NotificationPreferencesProvider>
        <NotificationProvider>
          <ExpoNotificationProvider>
            <ToastProvider>
              <QueryClientProvider client={queryClient}>
                <RootLayoutNav />
              </QueryClientProvider>
            </ToastProvider>
          </ExpoNotificationProvider>
        </NotificationProvider>
       </NotificationPreferencesProvider> 
      </AppThemeProvider>
    </AuthProvider>
  );
}



import { useAuth } from '@/contexts/AuthContext';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import AppLoader from '@/components/primitives/AppLoader';

function RootLayoutNav() {
  // Central guard handles all routing decisions including welcome screen exposure
  useAuthGate();
  const { loading, status, isAuthenticated, profileError, retryProfile, signOut } = useAuth();
  const pathname = usePathname();
  const fade = React.useRef(new Animated.Value(0)).current;

  const shouldGate = React.useMemo(() => {
    if (loading) return true;
    if (!pathname) return true;
    const onAuthStack = pathname.startsWith('/(auth)');
    const onMainStack = pathname.startsWith('/(main)');
    const onRoot = pathname === '/' || pathname === '';
    if (status === 'authenticated') {
      if (onAuthStack || onRoot) return true;
      // Prevent flicker when redirecting away from auth before router updates
      if (!isAuthenticated) return true;
    }
    if (status === 'unauthenticated' && onMainStack) {
      return true;
    }
    return false;
  }, [loading, pathname, status, isAuthenticated]);
  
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
    <ThemeProvider value={DefaultTheme}>
      {shouldGate && (
        <Animated.View
          pointerEvents="auto"
          style={{ opacity: fade }}
        >
          {profileError && status === 'initializing' ? (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 12, backgroundColor: '#ffffff' }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: '#0f172a', textAlign: 'center' }}>
                Couldn&apos;t load your profile
              </Text>
              <Text style={{ fontSize: 14, color: '#475569', textAlign: 'center' }}>{profileError}</Text>
              <Pressable
                onPress={() => void retryProfile()}
                style={{ paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10, backgroundColor: '#0a5d47' }}
              >
                <Text style={{ color: '#ffffff', fontWeight: '600' }}>Retry</Text>
              </Pressable>
              <Pressable
                onPress={() => void signOut()}
                style={{ paddingHorizontal: 20, paddingVertical: 10 }}
              >
                <Text style={{ color: '#475569', fontWeight: '600' }}>Sign Out</Text>
              </Pressable>
            </View>
          ) : (
            <AppLoader />
          )}
        </Animated.View>
      )}
      <Stack screenOptions={{ headerShown: false }}>
        {/**
         * Note: Do not declare group routes like (auth), (onboarding), or (admin) here.
         * Expo Router flattens group segments and they are not navigable by themselves.
         * Declaring non-existent children can cause "No route named '(group)' exists" errors.
         * Leaving the Stack empty allows Expo Router to auto-register leaf screens.
         */}
      </Stack>
    </ThemeProvider>
  );
}