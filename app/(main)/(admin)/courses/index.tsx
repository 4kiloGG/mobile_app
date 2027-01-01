import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { apiGet } from '@/services/api/client';
import { createCourse } from '@/services/courses';
import { canManageCourses } from '@/utils/staff-access';

interface Course {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  status: string;
  cover_image_url?: string | null;
  created_at: string;
}

export default function AdminCoursesListScreen() {
  const { token, isAdmin, user } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [items, setItems] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setError(null);
      const res: any = await apiGet('/courses/', token);
      setItems(res.items || []);
    } catch (e: any) {
      setError(e?.message || 'Failed to load courses');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(c => `${c.code} ${c.title}`.toLowerCase().includes(q));
  }, [items, search]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const openCreateModal = () => {
    setTitle('');
    setDescription('');
    setCreateError(null);
    setShowCreate(true);
  };

  const handleCreate = async () => {
    if (!token || creating) return;
    const trimmed = title.trim();
    if (!trimmed) {
      setCreateError('Course title is required.');
      return;
    }
    setCreateError(null);
    setCreating(true);
    try {
      await createCourse(token, {
        title: trimmed,
        description: description.trim() || undefined,
      });
      setShowCreate(false);
      setTitle('');
      setDescription('');
      await onRefresh();
    } catch (e: any) {
      setCreateError(e?.message || 'Failed to create course.');
    } finally {
      setCreating(false);
    }
  };

  const isFiltered = search.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Course Manager"
        subtitle="Create and manage fellowship courses"
        icon="school-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList<Course>
        data={filteredItems}
        keyExtractor={item => item.id}
        contentContainerStyle={{
          padding: spacing[4],
          gap: spacing[3],
          paddingBottom: 112,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void onRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <SearchBar
              placeholder="Search courses…"
              accessibilityLabel="Search admin courses"
              value={search}
              onChangeText={setSearch}
              style={{ flex: 1 }}
            />
            {isAdmin ? <Button title="+ New" size="sm" onPress={openCreateModal} /> : null}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ListSkeleton count={4} />
          ) : error ? (
            <LoadError message={error} onRetry={() => void load()} />
          ) : isFiltered && items.length > 0 ? (
            <EmptyState
              compact
              icon="search-outline"
              title="No Matching Courses"
              description={`No courses match “${search.trim()}”.`}
              action={
                <Button title="Clear search" variant="outline" onPress={() => setSearch('')} />
              }
            />
          ) : (
            <EmptyState
              compact
              icon="school-outline"
              title="No Courses Yet"
              description={isAdmin ? 'Create your first course to get started.' : 'An admin has not added a course yet.'}
              action={isAdmin ? <Button title="+ New Course" onPress={openCreateModal} /> : undefined}
            />
          )
        }
        renderItem={({ item }) => (
          <Card padded={false} style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={`${item.code} ${item.title}`}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() =>
                router.push({
                  pathname: canManageCourses(user?.role)
                    ? '/(main)/(admin)/courses/(course)/overview'
                    : '/(main)/(admin)/courses/(course)/attendance',
                  params: { courseId: item.id },
                })
              }
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 72,
                paddingHorizontal: 16,
                paddingVertical: 14,
                gap: 12,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Typography
                  variant="bodyMd"
                  style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
                >
                  {item.title}
                </Typography>
                <Typography variant="bodySmMuted">{item.code}</Typography>
                <StatusBadge
                  label={item.status}
                  tone={item.status === 'active' ? 'success' : 'neutral'}
                />
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          </Card>
        )}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={showCreate} animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <View style={{ flex: 1, backgroundColor: colors.bg }}>
          <ProfessionalHeader
            title="New Course"
            subtitle="Add a course to the catalog"
            icon="add-circle-outline"
            onBack={() => setShowCreate(false)}
          />
          <ScrollView
            contentContainerStyle={{ padding: spacing[4], gap: spacing[3] }}
            keyboardShouldPersistTaps="handled"
          >
            <TextInput
              accessibilityLabel="Course title"
              placeholder="Title"
              value={title}
              onChangeText={val => {
                setTitle(val);
                if (createError) setCreateError(null);
              }}
              placeholderTextColor={colors.textPlaceholder}
              style={{
                minHeight: 48,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
                paddingHorizontal: 12,
                borderRadius: 10,
                color: colors.charcoal,
              }}
            />
            <TextInput
              accessibilityLabel="Course description"
              placeholder="Description (optional)"
              value={description}
              onChangeText={setDescription}
              multiline
              placeholderTextColor={colors.textPlaceholder}
              style={{
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderSubtle,
                borderWidth: 1,
                padding: 12,
                borderRadius: 10,
                minHeight: 110,
                textAlignVertical: 'top',
                color: colors.charcoal,
              }}
            />
            {createError ? (
              <Typography variant="bodySm" style={{ color: colors.statusError }}>
                {createError}
              </Typography>
            ) : null}
            <Button
              title={creating ? 'Creating…' : 'Create Course'}
              loading={creating}
              disabled={creating}
              fullWidth
              onPress={() => void handleCreate()}
            />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
