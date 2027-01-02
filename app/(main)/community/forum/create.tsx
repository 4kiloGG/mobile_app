
import React, { useEffect } from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { ForumPostEditor } from '@/components/forms/forum/ForumPostEditor';
import { useQueryClient } from '@tanstack/react-query';
import { contentKeys } from '@/services/cache/keys-content';

export default function ForumCreateScreen() {
  const { isAuthenticated, status } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();

  useEffect(() => {
    if (status !== 'initializing' && !isAuthenticated) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, router]);

  const handleBack = () => {
    router.back();
  };

  const handlePostCreated = () => {
    void client.invalidateQueries({ queryKey: contentKeys.forum.lists() });
    router.back();
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Start Discussion"
        subtitle="Ask questions and share experiences"
        icon="chatbubbles"
        onBack={handleBack}
      />

      <ScrollView keyboardShouldPersistTaps="handled" 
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
          <ForumPostEditor onSaved={handlePostCreated} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}