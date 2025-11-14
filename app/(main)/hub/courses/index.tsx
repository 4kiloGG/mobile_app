import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CoursesIndexRedirect() {
  const router = useRouter();
  const { colors } = useThemeTokens();

  useEffect(() => {
    // Redirect the old index route to the tabbed Home screen
    router.replace('/(main)/hub/courses/(course)/home');
  }, [router]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator />
    </View>
  );
}
