import React, { useCallback, useEffect } from 'react';
import { ScrollView, View, Alert } from 'react-native';
import AnnouncementEditor from '../../../components/composite/AnnouncementEditor';
import { Typography } from '../../../components/primitives/Typography';
import { createAnnouncement } from '../../../services/announcements/announcementsAdmin';
import { useToast } from '../../../components/primitives/Toast';
import { useRouter } from 'expo-router';
import { useAuth } from '../../../contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

export default function AnnouncementCreateScreen() {
  const router = useRouter();
  const { token, user, isAuthenticated, isAdmin, status } = useAuth();
  const { colors } = useThemeTokens();

  const { show } = useToast();
  useEffect(() => {
    if (status !== 'initializing' && (!isAuthenticated || !isAdmin)) {
      try { router.replace('/(auth)/login'); } catch {}
    }
  }, [status, isAuthenticated, isAdmin, router]);

  const submit = useCallback(async (data: { title: string; body: string; tags: string[] }) => {
    if (!token || !isAdmin) { Alert.alert('Admin required'); return; }
    const ann = await createAnnouncement(data, token);
    show('Announcement created', 'success');
    router.replace(`/announcements/${ann.id}`);
  }, [token, isAdmin]);

  if (status === 'initializing') return null;
  if (!isAuthenticated || !isAdmin) return null;

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 64, paddingHorizontal:20, paddingTop:24 }}>
      <Typography variant="headingLg" className="mb-4">New Announcement</Typography>
      <AnnouncementEditor onSubmit={submit} />
    </ScrollView>
  );
}
