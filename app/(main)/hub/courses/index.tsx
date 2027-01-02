import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function CoursesIndexRedirect() {
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { courseId, title } = useLocalSearchParams<{ courseId?: string; title?: string }>();

  useEffect(() => {
    // Redirect the old index route to the tabbed Home screen
    router.replace({ pathname: '/(main)/hub/courses/(course)/home', params: { courseId, title } });
  }, [courseId, router, title]);

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg }}>
      <ActivityIndicator />
    </View>
  );
}
