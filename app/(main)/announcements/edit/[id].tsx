import React, { useEffect, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/primitives/Toast';
import AnnouncementEditor from '@/components/composite/AnnouncementEditor';
import { useQueryClient } from '@tanstack/react-query';
import { useConfirmDelete } from '@/hooks/useConfirmDelete';
import { contentKeys } from '@/services/cache/keys-content';
import { updateAnnouncement, deleteAnnouncement } from '@/services/announcements/announcementsAdmin';
import { getAnnouncement, Announcement } from '@/services/announcements/announcements';

export default function EditAnnouncementScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, isAuthenticated, isAdmin, status } = useAuth();
  const router = useRouter();
  const { colors } = useThemeTokens();
  const { show } = useToast();
  const client = useQueryClient();
  
  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!id || !token) return;
    
    const loadAnnouncement = async () => {
      try {
        const fullAnnouncement = await getAnnouncement(id);
        setAnnouncement(fullAnnouncement);
      } catch (err) {
        console.error('Failed to load announcement:', err);
        setError('Failed to load announcement');
      } finally {
        setLoading(false);
      }
    };

    loadAnnouncement();
  }, [id, token]);

  const handleUpdateAnnouncement = async (announcementData: any) => {
    if (!announcement || !token) return;

    try {
      await updateAnnouncement(announcement.id, announcementData, token);
      void client.invalidateQueries({ queryKey: contentKeys.announcements.all });
      show('Announcement updated successfully!', 'success');
      router.back();
    } catch (error) {
      console.error('Failed to update announcement:', error);
      show('Failed to update announcement. Please try again.', 'error');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const { confirmDelete, deleting } = useConfirmDelete({
    title: 'Delete Announcement',
    message: 'Are you sure you want to delete this announcement? This action cannot be undone.',
    remove: () => deleteAnnouncement(id!, token!),
    listKey: contentKeys.announcements.lists(),
    onDeleted: () => router.replace('/announcements'),
  });

  if (loading) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Loading..."
          subtitle="Please wait while we load the announcement"
          icon="megaphone"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  if (error || !announcement) {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
        <ProfessionalHeader
          title="Error"
          subtitle={error || "Announcement not found"}
          icon="alert-circle"
          onBack={handleBack}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.surface }}>
      <ProfessionalHeader
        title="Edit Announcement"
        subtitle={`Editing: ${announcement.title}`}
        icon="megaphone"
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
          <AnnouncementEditor
            initial={{
              title: announcement.title,
              body: announcement.body,
              tags: announcement.tags || [],
              image_path: announcement.image_path,
              image_alt: announcement.image_alt,
            }}
            onSubmit={handleUpdateAnnouncement}
            submitLabel="Update Announcement"
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}