import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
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
import { useCourseContext } from '@/contexts/CourseContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useMyCourses } from '@/hooks/useMyCourses';
import type { MyCourseSummary } from '@/services/courses';

export default function MyCoursesScreen() {
  const { items, loading, refreshing, error, refresh } = useMyCourses();
  const [searchQuery, setSearchQuery] = useState('');
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const { setCourse } = useCourseContext();

  const handleRefresh = useCallback(() => {
    void refresh();
  }, [refresh]);

  const handleOpenCourse = useCallback(
    (item: MyCourseSummary) => {
      setCourse(item.course_id);
      router.push({
        pathname: '/(main)/hub/courses',
        params: { courseId: item.course_id, title: item.title },
      });
    },
    [setCourse, router],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter(item => `${item.code} ${item.title}`.toLowerCase().includes(q));
  }, [items, searchQuery]);

  const renderItem = useCallback(
    ({ item }: { item: MyCourseSummary }) => {
      const archived = item.status === 'archived';
      return (
        <Card padded={false} style={{ overflow: 'hidden', borderColor: colors.borderSubtle, borderWidth: 1 }}>
          <Pressable
            cssInterop={false}
            accessibilityRole="button"
            accessibilityLabel={`${item.code} ${item.title}`}
            android_ripple={{ color: colors.surfacePressed }}
            onPress={() => handleOpenCourse(item)}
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
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.primary + '16',
              }}
            >
              <Ionicons name="book-outline" size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Typography
                variant="bodyMd"
                style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
              >
                {item.code} – {item.title}
              </Typography>
              <StatusBadge
                label={archived ? 'Completed / Archived' : 'Active'}
                tone={archived ? 'neutral' : 'success'}
              />
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        </Card>
      );
    },
    [colors, handleOpenCourse],
  );

  const isFiltered = searchQuery.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="My Courses"
        subtitle="Your enrolled courses and study materials"
        icon="book-outline"
        onBack={typeof router.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList<MyCourseSummary>
        data={filteredItems}
        keyExtractor={item => item.course_id}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: spacing[4],
          gap: spacing[3],
          paddingBottom: 112,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          items.length > 0 ? (
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search your courses…"
              accessibilityLabel="Search my courses"
              style={{ marginBottom: 4 }}
            />
          ) : null
        }
        ListEmptyComponent={
          loading && items.length === 0 ? (
            <ListSkeleton count={4} />
          ) : error && items.length === 0 ? (
            <LoadError
              message={error.message || 'Failed to load your courses.'}
              onRetry={handleRefresh}
            />
          ) : isFiltered && items.length > 0 ? (
            <EmptyState
              compact
              icon="search-outline"
              title="No Matching Courses"
              description={`No enrolled courses match “${searchQuery.trim()}”.`}
              action={
                <Button title="Clear search" variant="outline" onPress={() => setSearchQuery('')} />
              }
            />
          ) : (
            <EmptyState
              compact
              icon="book-outline"
              title="No Courses Yet"
              description="Register for an open course run to start learning."
              action={
                <Button
                  title="Browse Open Courses"
                  onPress={() => router.push('/(main)/hub/register-course' as any)}
                />
              }
            />
          )
        }
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
