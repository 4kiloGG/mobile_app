import React, { useEffect, useState, useCallback } from 'react';
import { useLocalSearchParams, useRouter, useNavigation } from 'expo-router';
import { View, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import TagChip from '@/components/primitives/TagChip';
import { getAnnouncement, Announcement, announcementsEvents } from '@/services/announcements/announcements';
import { updateAnnouncement, deleteAnnouncement } from '@/services/announcements/announcementsAdmin';
import { useToast } from '@/components/primitives/Toast';
import AnnouncementEditor from '@/components/composite/AnnouncementEditor';
import { useAuth } from '@/contexts/AuthContext';
import { formatRelative, formatAbsolute } from '@/utils/relative-time';
import MarkdownRenderer from '@/components/primitives/MarkdownRenderer';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface DetailState {
  item: Announcement | null;
  loading: boolean;
  error: string | null;
  editing: boolean;
  deleting: boolean;
}

export default function AnnouncementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { token, user } = useAuth();
  const { show } = useToast();
  const [state, setState] = useState<DetailState>({ item: null, loading: true, error: null, editing: false, deleting: false });
  const { colors, mode } = useThemeTokens();

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setState(s => ({ ...s, loading: true, error: null }));
  const data = await getAnnouncement(id);
  setState(s => ({ ...s, item: data, loading: false, error: null }));
    } catch (e: any) {
  setState(s => ({ ...s, item: null, loading: false, error: e?.message || 'Failed to load announcement' }));
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  if (state.loading) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}>
        <ActivityIndicator />
        {state.error && <Typography className="mt-3" style={{ color: colors.danger }}>{state.error}</Typography>}
      </View>
    );
  }

  if (state.error) {
    return (
      <View style={{ flex:1, alignItems:'center', justifyContent:'center', paddingHorizontal:24, backgroundColor: colors.bg }}>
        <Typography className="mb-4" style={{ color: colors.danger }}>{state.error}</Typography>
        <Pressable onPress={load} style={{ paddingHorizontal:16, paddingVertical:8, borderRadius:8, backgroundColor: colors.primary }}>
          <Typography className="text-white">Retry</Typography>
        </Pressable>
      </View>
    );
  }

  if (!state.item) {
    return <View style={{ flex:1, alignItems:'center', justifyContent:'center', backgroundColor: colors.bg }}><Typography>No announcement found.</Typography></View>;
  }

  const { title, body, created_at, tags, id: annId, image_path, image_alt } = state.item;

  const nav: any = useNavigation();
  const handleBack = () => {
    try {
      if (nav?.canGoBack?.()) {
        router.back();
      } else {
        router.replace('/announcements');
      }
    } catch {
      router.replace('/announcements');
    }
  };

  const isAdmin = user?.role === 'admin';
  // Safety: if role not admin but editing somehow active (e.g., stale state) reset.
  if (!isAdmin && state.editing) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    setState(s => s.editing ? { ...s, editing: false } : s);
  }

  const handleEditSubmit = async (data: { title: string; body: string; tags: string[] }) => {
    if (!token) return;
  const updated = await updateAnnouncement(annId, data, token);
  setState(s => ({ ...s, item: updated, editing: false }));
  announcementsEvents.emit('updated', updated);
  show('Announcement updated', 'success');
  };

  const handleDelete = async () => {
    if (!token) return;
    setState(s => ({ ...s, deleting: true }));
  try { await deleteAnnouncement(annId, token); announcementsEvents.emit('deleted', annId); show('Announcement deleted', 'success'); router.replace('/announcements'); } catch (e) { show('Delete failed', 'error'); } finally { setState(s => ({ ...s, deleting: false })); }
  };

  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingBottom: 96, paddingHorizontal:20, paddingTop:24 }}>
      <Pressable accessibilityRole="button" onPress={handleBack} style={{ marginBottom:16 }}>
        <Typography style={{ color: colors.primary }}>Back</Typography>
      </Pressable>
      {state.editing ? (
        <AnnouncementEditor
          initial={{ title, body, tags: (tags || undefined), image_path, image_alt }}
          submitLabel="Update"
          onSubmit={handleEditSubmit}
          onCancel={() => setState(s => ({ ...s, editing: false }))}
        />
      ) : (
        <>
          <Typography variant="headingLg" className="mb-2">{title}</Typography>
          <Typography variant="bodySmMuted" className="mb-4">{formatRelative(created_at)} • {formatAbsolute(created_at)}</Typography>
          {tags && tags.length > 0 && (
            <View className="flex-row flex-wrap mb-4">
              {tags.map(t => <TagChip key={t} label={t} />)}
            </View>
          )}
          <View style={{ marginBottom:24 }}>
            <MarkdownRenderer content={body} />
          </View>
        </>
      )}
      {isAdmin && !state.editing && (
        <View style={{ flexDirection:'row', marginTop:8 }}>
          <Pressable onPress={() => setState(s => ({ ...s, editing: true }))} disabled={state.deleting} style={{ paddingHorizontal:16, paddingVertical:10, borderRadius:8, backgroundColor: colors.primary, marginRight:12 }}>
            <Typography className="text-white">Edit</Typography>
          </Pressable>
          <Pressable onPress={handleDelete} disabled={state.deleting} style={{ paddingHorizontal:16, paddingVertical:10, borderRadius:8, backgroundColor: colors.danger }}>
            <Typography className="text-white">{state.deleting ? '...' : 'Delete'}</Typography>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
