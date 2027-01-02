import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import { fetchForumPost } from '@/services/forum';
import { ForumPostEditor } from '@/components/forms/forum/ForumPostEditor';
import { useQueryClient } from '@tanstack/react-query';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { contentKeys } from '@/services/cache/keys-content';
import { deleteForumPost } from '@/services/forum/mutations';
import type { ForumPost } from '@/schemas/forum/post';

export default function ForumEditScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, user } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const client = useQueryClient();
  
  const [post, setPost] = useState<ForumPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    
    const loadPost = async () => {
      try {
        const forumPost = await fetchForumPost(id, token || undefined);
        if (isAuthenticated && user && user.id !== forumPost.author_user_id) {
          setError('You can only edit your own posts');
          return;
        }
        setPost(forumPost);
      } catch (err) {
        console.error('Failed to load forum post:', err);
        setError('Failed to load forum post');
      } finally {
        setLoading(false);
      }
    };

    loadPost();
  }, [id, isAuthenticated, user, token]);

  const handlePostSaved = (savedPost: ForumPost) => {
    void client.invalidateQueries({ queryKey: contentKeys.forum.all });
    show('Forum post updated successfully!', 'success');
    router.replace(`/community/forum/${savedPost.id}`);
  };

  const handleBack = () => {
    router.back();
  };

  const { confirmDelete, deleting } = useConfirmDelete({
    title: 'Delete Discussion',
    message: 'Are you sure you want to delete this discussion? This action cannot be undone.',
    remove: () => deleteForumPost(id!, token!),
    listKey: contentKeys.forum.lists(),
    onDeleted: () => router.replace('/community'),
  });

  if (!isAuthenticated) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Authentication Required"
          subtitle="Please log in to edit forum posts"
          icon="log-in"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Loading..."
          subtitle="Please wait while we load the forum post"
          icon="chatbubbles"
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
          subtitle={error || "Forum post not found"}
          icon="alert-circle"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Edit Discussion"
        subtitle={`Editing: ${post.title}`}
        icon="chatbubbles"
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
          <ForumPostEditor
            initial={post}
            onSaved={handlePostSaved}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}