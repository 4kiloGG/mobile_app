import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Share, Switch, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { EmptyState } from '@/components/primitives/EmptyState';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import Select from '@/components/primitives/Select';
import { SearchBar } from '@/components/primitives/SearchBar';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import TextField from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { ACCOUNT_ROLES, AdminAccount } from '@/schemas/admin-account';
import { adminKeys } from '@/services/cache/keys-admin';
import { listStudents } from '@/services/families';
import { ROLE_INFO, roleLabel, statusInfo } from '@/utils/account-labels';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

type Row = {
  id: string;
  member_id?: string | null;
  full_name?: string | null;
  department?: string | null;
  academic_year?: string | null;
  batch_year?: number | null;
  joined_on?: string | null;
  year_of_study?: number | null;
  role?: string | null;
  account_status?: string | null;
};

const ROLE_OPTIONS = [
  { label: 'All roles', value: '' },
  ...ACCOUNT_ROLES.map(role => ({ label: ROLE_INFO[role].label, value: role as string })),
];
const STATUS_OPTIONS = [
  { label: 'All accounts', value: '' },
  ...['active', 'pending', 'rejected', 'disabled', 'graduated'].map(value => ({ label: statusInfo(value).label, value })),
];

export default function AdminStudentsScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const queryClient = useQueryClient();
  const openedRef = useRef<string | null>(null);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState<string | undefined>();
  const [batchYearInput, setBatchYearInput] = useState('');
  const [unassignedOnly, setUnassignedOnly] = useState(false);
  const [role, setRole] = useState('');
  const [accountStatus, setAccountStatus] = useState('');
  const [items, setItems] = useState<Row[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const cursorRef = useRef<string | null>(null);
  const loadingMoreRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parsedBatchYear = useMemo(() => {
    const trimmed = batchYearInput.trim();
    if (!/^\d{4}$/.test(trimmed)) return undefined;
    return Number(trimmed);
  }, [batchYearInput]);

  const fetchPage = useCallback(
    async (
      reset = false,
      overrides?: {
        search?: string;
        department?: string | undefined;
        batchYear?: number | undefined;
        unassignedOnly?: boolean;
      },
      isRefresh = false,
    ) => {
      if (!token) return;
      if (!reset && (loadingMoreRef.current || !cursorRef.current)) return;

      const activeSearch = overrides?.search ?? search;
      const activeDept = overrides && 'department' in overrides ? overrides.department : department;
      const activeBatch = overrides && 'batchYear' in overrides ? overrides.batchYear : parsedBatchYear;
      const activeUnassigned = overrides?.unassignedOnly ?? unassignedOnly;

      if (reset) {
        cursorRef.current = null;
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
      } else {
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }

      try {
        const res = await listStudents(token, {
          search: activeSearch || undefined,
          department: activeDept || undefined,
          batch_year: activeBatch,
          unassigned_only: activeUnassigned,
          role: role || undefined,
          account_status: accountStatus || undefined,
          limit: 50,
          cursor: reset ? undefined : cursorRef.current || undefined,
        });
        const page: Row[] = res?.items || [];
        setItems(prev => (reset ? page : [...prev, ...page]));
        cursorRef.current = res?.next_cursor ?? null;
        setHasMore(Boolean(res?.next_cursor));
        setError(null);
      } catch (e: any) {
        setError(e?.message || 'Failed to load students');
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;
      }
    },
    [token, search, department, parsedBatchYear, unassignedOnly, role, accountStatus],
  );

  useEffect(() => {
    void fetchPage(true);
  }, [fetchPage]);

  // Coming back from a person's page: show their new role or status without loading the whole list again.
  useFocusEffect(
    useCallback(() => {
      const id = openedRef.current;
      openedRef.current = null;
      const account = id ? queryClient.getQueryData<AdminAccount>(adminKeys.account(id)) : undefined;
      if (!account) return;
      setItems(prev => prev.map(item =>
        item.id === id ? { ...item, role: account.role, account_status: account.account_status } : item));
    }, [queryClient]),
  );

  const openStudent = useCallback(
    (id: string) => {
      openedRef.current = id;
      router.push({ pathname: '/students/[id]', params: { id } });
    },
    [router],
  );

  const onEndReached = useCallback(() => {
    if (!loading && !loadingMore && hasMore) {
      void fetchPage(false);
    }
  }, [loading, loadingMore, hasMore, fetchPage]);

  const handleReset = useCallback(() => {
    setSearch('');
    setDepartment(undefined);
    setBatchYearInput('');
    setUnassignedOnly(false);
    setRole('');
    setAccountStatus('');
  }, []);

  const onExport = useCallback(async () => {
    const header = ['id', 'member_id', 'full_name', 'department', 'batch_year', 'joined_on', 'year_of_study'];
    const body = items.map(r =>
      [
        r.id,
        r.member_id || '',
        r.full_name || '',
        r.department || '',
        r.batch_year ?? '',
        r.joined_on || '',
        r.year_of_study ?? '',
      ].join(','),
    );
    const csv = [header.join(','), ...body].join('\n');
    try {
      await Share.share({ message: csv });
    } catch {
      // User dismissed share sheet
    }
  }, [items]);

  const renderItem = useCallback(
    ({ item }: { item: Row }) => {
      const identity = formatMemberIdentity(
        item.member_id,
        item.batch_year,
        item.year_of_study,
        item.academic_year,
      );
      const staff = Boolean(item.role) && item.role !== 'student';
      const offNormal = Boolean(item.account_status) && item.account_status !== 'active';
      return (
        <Pressable
          onPress={() => openStudent(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${item.full_name || 'student'}`}
        >
          <Card padded style={{ marginBottom: 12, borderColor: colors.borderSubtle, borderWidth: 1, gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <Typography
                variant="bodyMd"
                style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold', flex: 1 }}
              >
                {item.full_name || item.id}
              </Typography>
              {item.batch_year != null ? (
                <StatusBadge label={`Batch ${item.batch_year}`} tone="info" />
              ) : null}
            </View>
            <Typography variant="bodySmMuted">
              {[item.department, identity].filter(Boolean).join(' • ')}
            </Typography>
            {staff || offNormal ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {staff ? <StatusBadge label={roleLabel(item.role)} tone="neutral" /> : null}
                {offNormal ? <StatusBadge {...statusInfo(item.account_status)} /> : null}
              </View>
            ) : null}
          </Card>
        </Pressable>
      );
    },
    [colors, openStudent],
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Students"
        subtitle="Search, filter & export fellowship members"
        icon="people-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <FlatList<Row>
        data={items}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={{
          padding: spacing[4],
          paddingBottom: 112,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void fetchPage(true, undefined, true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        onEndReachedThreshold={0.5}
        onEndReached={onEndReached}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 16 }}>
            <SearchBar
              placeholder="Search name or member ID"
              accessibilityLabel="Search students"
              value={search}
              onChangeText={setSearch}
            />
            <TextField
              placeholder="Batch year (E.C., e.g. 2016)"
              value={batchYearInput}
              onChangeText={setBatchYearInput}
              keyboardType="numeric"
            />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Select label="Role" value={role} options={ROLE_OPTIONS} onChange={setRole} className="mb-0" />
              </View>
              <View style={{ flex: 1 }}>
                <Select label="Account" value={accountStatus} options={STATUS_OPTIONS} onChange={setAccountStatus} className="mb-0" />
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
              <Typography variant="bodySmMuted">Unassigned only</Typography>
              <Switch
                accessibilityLabel="Show unassigned students only"
                value={unassignedOnly}
                onValueChange={setUnassignedOnly}
              />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Button title="Add student" size="sm" onPress={() => router.push('/students/add')} />
              <Button title="Apply" size="sm" variant="outline" onPress={() => void fetchPage(true)} />
              <Button title="Reset" size="sm" variant="ghost" onPress={handleReset} />
              <Button title="Export CSV" size="sm" variant="outline" onPress={() => void onExport()} />
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <ListSkeleton count={4} />
          ) : error ? (
            <LoadError message={error} onRetry={() => void fetchPage(true)} />
          ) : (
            <EmptyState
              compact
              icon="people-outline"
              title="No Students Found"
              description="Try adjusting your search or filter criteria."
              action={
                <Button title="Reset filters" variant="outline" onPress={handleReset} />
              }
            />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={{ paddingVertical: 16, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}
