import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Modal, RefreshControl, View } from 'react-native';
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
import QRScanner from '@/components/QRScanner';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useCourseRegistration, useOpenCourseRuns } from '@/hooks/useCourseRegistration';
import type { OpenCourseRun } from '@/schemas/course-runs';
import { errorMessage } from '@/utils/error-message';
import { registrationErrorMessage } from '@/utils/registration';

export default function RegisterCourseScreen() {
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const { data: runs, error, isLoading, isRefetching, refetch } = useOpenCourseRuns();
  const { register, registering } = useCourseRegistration();
  const [scanning, setScanning] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleRegister = useCallback(
    async (target: { run_id: string } | { qr_code: string }) => {
      if (registering) return;
      try {
        const { already_registered } = await register(target);
        Alert.alert(
          already_registered ? 'Already registered' : 'Registered',
          already_registered ? 'You are already in this course.' : 'You can find the course in My Courses.',
        );
      } catch (e) {
        Alert.alert('Not registered', registrationErrorMessage(e));
      } finally {
        setScanning(false);
      }
    },
    [register, registering],
  );

  const allRuns = runs ?? [];
  const filteredRuns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allRuns;
    return allRuns.filter(run => {
      const hay = `${run.course_title ?? ''} ${run.course_code ?? ''} ${run.ec_year} ${run.batch_year ?? 'all batches'}`.toLowerCase();
      return hay.includes(q);
    });
  }, [allRuns, searchQuery]);

  const isFiltered = searchQuery.trim().length > 0;

  const renderItem = useCallback(
    ({ item }: { item: OpenCourseRun }) => (
      <RunCard
        run={item}
        busy={registering}
        onRegister={() => void handleRegister({ run_id: item.id })}
      />
    ),
    [registering, handleRegister],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Register for a Course"
        subtitle="Open course runs for your batch"
        icon="add-circle-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList<OpenCourseRun>
        data={filteredRuns}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: spacing[4],
          gap: spacing[3],
          paddingBottom: 112,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        ListHeaderComponent={
          <View style={{ gap: spacing[3], marginBottom: 4 }}>
            <Button
              title="Scan registration QR"
              variant="outline"
              fullWidth
              leftIcon={<Ionicons name="qr-code-outline" size={18} color={colors.primary} />}
              disabled={registering}
              onPress={() => setScanning(true)}
            />
            <SearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search courses by title, code, or batch…"
              accessibilityLabel="Search open courses"
            />
          </View>
        }
        ListEmptyComponent={
          isLoading ? (
            <ListSkeleton count={3} />
          ) : error && !runs ? (
            <LoadError
              message={errorMessage(error, 'Failed to load open courses.')}
              onRetry={() => void refetch()}
            />
          ) : isFiltered && allRuns.length > 0 ? (
            <EmptyState
              compact
              icon="search-outline"
              title="No Matching Courses"
              description={`No open course runs match “${searchQuery.trim()}”.`}
              action={
                <Button title="Clear search" variant="outline" onPress={() => setSearchQuery('')} />
              }
            />
          ) : (
            <EmptyState
              compact
              icon="school-outline"
              title="No Open Courses"
              description="No courses are open for registration right now."
            />
          )
        }
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />

      <Modal visible={scanning} animationType="slide" onRequestClose={() => setScanning(false)}>
        <QRScanner
          isScanning={!registering}
          onScan={text => void handleRegister({ qr_code: text })}
          onClose={() => setScanning(false)}
        />
      </Modal>
    </View>
  );
}

function RunCard({ run, busy, onRegister }: { run: OpenCourseRun; busy: boolean; onRegister: () => void }) {
  return (
    <Card padded style={{ gap: 10 }}>
      <View style={{ gap: 4 }}>
        <Typography variant="headingSm">{run.course_title ?? 'Course'}</Typography>
        <Typography variant="bodySmMuted">
          {[run.course_code, `${run.ec_year} E.C.`, run.batch_year != null ? `Batch ${run.batch_year}` : 'All batches']
            .filter(Boolean)
            .join(' · ')}
        </Typography>
      </View>
      {run.registered ? (
        <StatusBadge label="Registered" tone="success" />
      ) : run.can_register ? (
        <Button title="Register" fullWidth disabled={busy} onPress={onRegister} />
      ) : (
        <StatusBadge label="Not open to your batch" tone="neutral" />
      )}
    </Card>
  );
}
