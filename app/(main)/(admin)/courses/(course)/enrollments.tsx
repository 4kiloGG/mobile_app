import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from 'react-native';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { Typography } from '@/components/primitives/Typography';
import { useAdminCourse } from '@/contexts/AdminCourseContext';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { enrollStudents, listEnrollments, removeEnrollment } from '@/services/courses';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

export default function AdminCourseEnrollments() {
  const { colors, spacing } = useThemeTokens();
  const { token } = useAuth();
  const { courseId } = useAdminCourse();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ids, setIds] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  const horizontalPad = spacing?.[4] ?? 16;

  const refresh = useCallback(async () => {
    if (!token || !courseId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await listEnrollments(token, courseId);
      setItems(res.items || []);
      setLoaded(true);
    } catch (e: any) {
      setError(e?.message || 'Failed to load enrollments.');
    } finally {
      setLoading(false);
    }
  }, [token, courseId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(e => {
      const name = String(e.student_name || '').toLowerCase();
      const sid = String(e.student_id || '').toLowerCase();
      const mid = String(e.member_id || '').toLowerCase();
      return name.includes(q) || sid.includes(q) || mid.includes(q);
    });
  }, [items, query]);

  const handleAdd = async () => {
    if (!token || !courseId || !ids.trim()) return;
    const list = ids.split(/[\s,]+/).map(s => s.trim()).filter(Boolean);
    if (!list.length) return;
    setBusy(true);
    try {
      await enrollStudents(token, courseId, list);
      setIds('');
      await refresh();
    } catch (e: any) {
      Alert.alert('Enrollment failed', e?.message || 'Could not enroll student(s).');
    } finally {
      setBusy(false);
    }
  };

  const confirmRemove = (item: any) => {
    if (!token || !courseId || !item.id) return;
    const label = item.student_name || item.student_id;
    Alert.alert('Remove enrollment', `Remove ${label} from this course?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await removeEnrollment(token, courseId, item.id);
              await refresh();
            } catch (e: any) {
              Alert.alert('Remove failed', e?.message || 'Could not remove enrollment.');
            } finally {
              setBusy(false);
            }
          })();
        },
      },
    ]);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: horizontalPad, gap: 12, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && loaded}
            onRefresh={() => void refresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        <Typography variant="headingSm" style={{ color: colors.charcoal }}>
          Enrollments ({items.length})
        </Typography>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            accessibilityLabel="Member IDs to enroll"
            value={ids}
            onChangeText={setIds}
            placeholder="Member IDs, e.g. GG-2017-0001"
            placeholderTextColor={colors.textMuted}
            style={{
              flex: 1,
              backgroundColor: colors.surface,
              borderColor: colors.borderSubtle,
              borderWidth: 1,
              padding: 10,
              borderRadius: 8,
              color: colors.charcoal,
            }}
          />
          <Button title="Add" disabled={busy || !ids.trim()} onPress={() => void handleAdd()} />
        </View>

        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder="Search enrolled students…"
          accessibilityLabel="Search enrolled students"
        />

        {loading && !loaded ? (
          <ListSkeleton count={3} />
        ) : error && !loaded ? (
          <LoadError message={error} onRetry={() => void refresh()} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={query.trim() ? 'No matching students' : 'No enrollments yet'}
            description={query.trim() ? 'Try another name or member ID.' : 'Add student IDs above to enroll them.'}
            action={
              query.trim() ? (
                <Button title="Clear search" variant="outline" size="sm" onPress={() => setQuery('')} />
              ) : undefined
            }
          />
        ) : (
          filtered.map(e => (
            <View
              key={e.id || e.student_id}
              style={{
                paddingVertical: 10,
                borderBottomColor: colors.borderSubtle,
                borderBottomWidth: 1,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <View style={{ flex: 1 }}>
                <Typography variant="body" style={{ color: colors.charcoal }}>
                  {e.student_name || e.student_id}
                </Typography>
                <Typography variant="bodySmMuted">
                  {formatMemberIdentity(e.member_id, e.batch_year, e.year_of_study, e.academic_year) || '-'}
                </Typography>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${e.student_name || e.student_id}`}
                hitSlop={8}
                disabled={busy}
                onPress={() => confirmRemove(e)}
                style={{ paddingVertical: 6, paddingHorizontal: 8, opacity: busy ? 0.5 : 1 }}
              >
                <Typography variant="bodySm" style={{ color: colors.statusError, fontFamily: 'Inter_600SemiBold' }}>
                  Remove
                </Typography>
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
