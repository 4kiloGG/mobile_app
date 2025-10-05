import React, { useEffect } from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { ForumPostEditor } from '@/components/forms/forum/ForumPostEditor';
import { emit, AppEvents } from '@/utils/appEvents';

export default function ForumCreateScreen() {
  const { isAuthenticated, status } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();

  useEffect(() => {
    if (status !== 'initializing' && !isAuthenticated) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, router]);

  const handleBack = () => {
    router.back();
  };

  const handlePostCreated = (post: any) => {
    emit(AppEvents.FORUM_CHANGED);
    router.back();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Start Discussion"
        subtitle="Ask questions and share experiences"
        icon="chatbubbles"
        onBack={handleBack}
      />

      <ScrollView 
        style={{ flex: 1 }}
        contentContainerStyle={{ 
          padding: 20,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{
          backgroundColor: colors.surfaceElevated,
          borderRadius: 20,
          padding: 20,
          shadowColor: colors.shadowTint,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          elevation: 4,
        }}>
          <ForumPostEditor
            initial={{
              id: '',
              title: '',
              category: 'general',
              body_markdown: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
              tags: [],
              images: [],
              author_user_id: '',
              locked: false
            }}
            onSaved={handlePostCreated}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}