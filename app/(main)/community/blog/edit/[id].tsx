import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import { fetchBlogPostById } from '@/services/blog';
import { BlogPostEditor } from '@/components/forms/blog/BlogPostEditor';
import { useQueryClient } from '@tanstack/react-query';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { deleteBlogPost } from '@/services/blog/admin';
import { contentKeys } from '@/services/cache/keys-content';
import type { BlogPost } from '@/schemas/blog/post';

export default function BlogEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, token } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const client = useQueryClient();
  
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      router.replace('/community');
      return;
    }
    
    if (!id || !token) return;
    
    const loadPost = async () => {
      try {
        const blogPost = await fetchBlogPostById(id as string, token);
        setPost(blogPost);
      } catch (err) {
        console.error('Failed to load blog post:', err);
        setError('Failed to load blog post');
      } finally {
        setLoading(false);
      }
    };

    loadPost();
  }, [id, token, isAdmin, router]);

  const handlePostSaved = () => {
    void client.invalidateQueries({ queryKey: contentKeys.blog.all });
    show('Blog post updated successfully!', 'success');
    router.back();
  };

  const handleBack = () => {
    router.back();
  };

  const { confirmDelete, deleting } = useConfirmDelete({
    title: 'Delete Blog Post',
    message: 'Are you sure you want to delete this blog post? This action cannot be undone.',
    remove: () => deleteBlogPost(id!, token!),
    listKey: contentKeys.blog.lists(),
    onDeleted: () => router.replace('/community'),
  });

  if (loading) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Loading..."
          subtitle="Please wait while we load the blog post"
          icon="library"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  if (error || !post) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Error"
          subtitle={error || "Blog post not found"}
          icon="alert-circle"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Edit Blog Post"
        subtitle={`Editing: ${post.title}`}
        icon="library"
        onBack={handleBack}
        rightActions={
          <Pressable
            onPress={confirmDelete}
            disabled={deleting}
            accessibilityLabel="Delete"
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginLeft: 12,
            }}
          >
            <Ionicons name="trash" size={20} color="white" />
          </Pressable>
        }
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
            initial={post}
            onSaved={handlePostSaved}
            mode="edit"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}