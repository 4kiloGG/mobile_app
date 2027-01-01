import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';

import { LoadError } from '@/components/composite/LoadError';
import { UserApprovalCard } from '@/components/composite/UserApprovalCard';
import { Button } from '@/components/primitives/Button';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { getPendingUsers, PendingUser } from '@/services/admin';
import { adminKeys } from '@/services/cache/keys-admin';

export default function PendingUsersScreen() {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, token } = useAuth();
  const authToken = token || user?.token;
  const router = useRouter();
  const { colors, spacing } = useThemeTokens();
  const queryClient = useQueryClient();

  const fetchPendingUsers = useCallback(
    async (isRefresh = false) => {
      if (!authToken) return;

      try {
        setError(null);
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const users = await getPendingUsers(authToken);
        setPendingUsers(users);
      } catch (err: any) {
        setError(err?.message || 'Failed to fetch pending users');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authToken],
  );

  useEffect(() => {
    void fetchPendingUsers();
  }, [fetchPendingUsers]);

  const handleUserApproved = useCallback(
    (userId: string) => {
      setPendingUsers(prev => prev.filter(u => u.user_id !== userId));
      void queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
    },
    [queryClient],
  );

  const handleUserRejected = useCallback(
    (userId: string) => {
      setPendingUsers(prev => prev.filter(u => u.user_id !== userId));
      void queryClient.invalidateQueries({ queryKey: adminKeys.stats() });
    },
    [queryClient],
  );

  const handleRefresh = useCallback(() => {
    void fetchPendingUsers(true);
  }, [fetchPendingUsers]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pendingUsers;
    return pendingUsers.filter(u => {
      const hay = `${u.first_name ?? ''} ${u.last_name ?? ''} ${u.email ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [pendingUsers, searchQuery]);

  const isFiltered = searchQuery.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ProfessionalHeader
        title="Pending Approvals"
        subtitle="Review and approve new registrations"
        icon="person-add-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList<PendingUser>
        data={filteredUsers}
        keyExtractor={item => item.user_id}
        renderItem={({ item }) => (
          <UserApprovalCard
            user={item}
            onUserApproved={handleUserApproved}
            onUserRejected={handleUserRejected}
          />
        )}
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
          <View style={{ gap: spacing[3], marginBottom: 4 }}>
            <StatusBadge
              label={`${pendingUsers.length} pending`}
              tone={pendingUsers.length > 0 ? 'warning' : 'success'}
            />
            {pendingUsers.length > 0 ? (
              <SearchBar
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search pending users…"
                accessibilityLabel="Search pending users"
              />
            ) : null}
          </View>
        }
        ListEmptyComponent={
          loading && !refreshing ? (
            <ListSkeleton count={3} />
          ) : error ? (
            <LoadError message={error} onRetry={handleRefresh} />
          ) : isFiltered && pendingUsers.length > 0 ? (
            <EmptyState
              compact
              icon="search-outline"
              title="No Matching Requests"
              description={`No pending users match “${searchQuery.trim()}”.`}
              action={
                <Button title="Clear search" variant="outline" onPress={() => setSearchQuery('')} />
              }
            />
          ) : (
            <EmptyState
              compact
              icon="checkmark-circle-outline"
              title="All caught up!"
              description="No pending user approvals at the moment."
              action={<Button title="Refresh" variant="outline" onPress={handleRefresh} />}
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
