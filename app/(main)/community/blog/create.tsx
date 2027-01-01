import React, { useEffect } from 'react';
import { View, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { BlogPostEditor } from '@/components/forms/blog/BlogPostEditor';
import { useQueryClient } from '@tanstack/react-query';
import { contentKeys } from '@/services/cache/keys-content';

export default function BlogCreateScreen() {
  const { isAdmin, status } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const client = useQueryClient();

  useEffect(() => {
    if (status !== 'initializing' && !isAdmin) {
      try { router.replace('/community'); } catch {}
    }
  }, [status, isAdmin, router]);

  const handleBack = () => {
    router.back();
  };

  const handlePostCreated = () => {
    void client.invalidateQueries({ queryKey: contentKeys.blog.lists() });
    router.back();
  };

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Create Blog Post"
        subtitle="Share your thoughts and insights"
        icon="library"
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
          <BlogPostEditor
            onSaved={handlePostCreated}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}