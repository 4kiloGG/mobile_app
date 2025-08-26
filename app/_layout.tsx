import FontAwesome from '@expo/vector-icons/FontAwesome';
import { DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { AuthContext, AuthProvider } from '../contexts/AuthContext';
import { ThemeProvider as AppThemeProvider } from '../contexts/ThemeContext';
import { ToastProvider } from '../components/primitives/Toast';
import { useAuthGate } from '../hooks/useAuthGate';
import "../global.css";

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

  return (
    <AuthProvider>
      <AppThemeProvider>
        <ToastProvider>
          <RootLayoutNav />
        </ToastProvider>
      </AppThemeProvider>
    </AuthProvider>
  );
}



import { useAuth } from '../contexts/AuthContext';
import { ActivityIndicator, View } from 'react-native';

function RootLayoutNav() {
  // Central guard handles all routing decisions including welcome screen exposure
  useAuthGate();
  const { loading } = useAuth();
  return (
    <ThemeProvider value={DefaultTheme}>
      {loading && (
        <View style={{ position: 'absolute', top:0, left:0, right:0, bottom:0, zIndex: 50, alignItems:'center', justifyContent:'center', backgroundColor: 'rgba(255,255,255,0.85)'}}>
          <ActivityIndicator size="large" />
        </View>
      )}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(onboarding)" />
        <Stack.Screen name="(main)" />
      </Stack>
    </ThemeProvider>
  );
}
