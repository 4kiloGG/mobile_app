import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { LoadError } from '@/components/composite/LoadError';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import TextField from '@/components/primitives/TextField';
import { useToast } from '@/components/primitives/Toast';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { ACCOUNT_ROLES, AccountRole, AdminAccount } from '@/schemas/admin-account';
import { approveUser, changeRole, getAccount, setAccountEnabled } from '@/services/admin';
import { adminKeys } from '@/services/cache/keys-admin';
import { describeAccountChange, ROLE_INFO, roleLabel, statusInfo } from '@/utils/account-labels';

type Change = { role: AccountRole } | { enabled: boolean } | { approve: true };

/** One person's account: their role, switching it off or on, and who changed what. */
export default function StudentAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const toast = useToast();
  const client = useQueryClient();
  const [picked, setPicked] = useState<AccountRole | null>(null);
  const [reason, setReason] = useState('');

  const key = adminKeys.account(id);
  const query = useQuery({ queryKey: key, queryFn: () => getAccount(id, token!), enabled: Boolean(token && id), staleTime: 0 });
  const account = query.data;

  const save = useMutation({
    mutationFn: async (change: Change): Promise<AdminAccount> => {
      if ('role' in change) return changeRole(id, change.role, reason.trim(), token!);
      if ('enabled' in change) return setAccountEnabled(id, change.enabled, reason.trim(), token!);
      await approveUser(account!.user_id, token!);
      return getAccount(id, token!);
    },
    onSuccess: updated => {
      client.setQueryData(key, updated);
      void client.invalidateQueries({ queryKey: adminKeys.stats() });
      setPicked(null);
      setReason('');
      toast.show('Saved', 'success');
    },
    onError: (error: any) => {
      Alert.alert('Not saved', error?.message || 'Something went wrong. Try again.');
      void query.refetch(); // another admin may have changed it
    },
  });

  const name = account?.full_name || account?.email || 'This person';
  const confirm = (title: string, message: string, action: string, change: Change, destructive = false) =>
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: action, style: destructive ? 'destructive' : 'default', onPress: () => save.mutate(change) },
    ]);

  const status = account?.account_status;
  const canChangeRole = Boolean(account && !account.is_self && status === 'active');
  const shownRole = picked ?? account?.role;

  const askRole = (role: AccountRole) =>
    confirm(
      `Make ${name} ${role === 'admin' ? 'an admin' : `a ${ROLE_INFO[role].label.replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())}`}?`,
      role === 'admin'
        ? 'An admin can see and change everything, including your account.'
        : `${ROLE_INFO[role].description} They may need to close and reopen the app.`,
      'Change role',
      { role },
      role === 'admin',
    );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ProfessionalHeader
        title={account?.full_name || 'Account'}
        subtitle="Role and account"
        icon="person-outline"
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={{ padding: spacing[4], paddingBottom: 112, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colors.primary} colors={[colors.primary]} />
        }
      >
        {!account ? (
          query.isError ? (
            <LoadError message={query.error.message || 'Failed to load the account.'} onRetry={() => void query.refetch()} />
          ) : (
            <ListSkeleton count={3} />
          )
        ) : (
          <>
            <Card padded style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                <StatusBadge {...statusInfo(status)} />
                <StatusBadge label={roleLabel(account.role)} />
                {account.batch_year != null ? <StatusBadge label={`Batch ${account.batch_year}`} tone="info" /> : null}
              </View>
              {account.email ? <Typography variant="bodyMd">{account.email}</Typography> : null}
              {account.member_id ? <Typography variant="bodySmMuted">{account.member_id}</Typography> : null}
            </Card>

            {account.is_self ? (
              <Card padded>
                <Typography variant="bodyMd">This is your own account. Another admin has to change it.</Typography>
              </Card>
            ) : status === 'pending' ? (
              <Card padded style={{ gap: 12 }}>
                <Typography variant="bodyMd">This person is waiting for approval.</Typography>
                <Button title="Open Pending User Approvals" variant="outline" onPress={() => router.push('/pending-users')} />
              </Card>
            ) : status === 'rejected' ? (
              <Card padded style={{ gap: 12 }}>
                <Typography variant="bodyMd">This account was refused. Approve it if that was a mistake.</Typography>
                <Button
                  title="Approve account"
                  loading={save.isPending}
                  onPress={() => confirm(`Approve ${name}?`, 'They can use the app again and get an email about it.', 'Approve', { approve: true })}
                />
              </Card>
            ) : (
              <>
                <Card padded style={{ gap: 12 }}>
                  <Typography variant="headingSm">Role</Typography>
                  {canChangeRole ? null : (
                    <Typography variant="bodySmMuted">
                      {status === 'disabled' ? 'Enable the account to change the role.' : 'Graduates have read-only access, so their role cannot change.'}
                    </Typography>
                  )}
                  {ACCOUNT_ROLES.map(role => {
                    const selected = shownRole === role;
                    const disabled = !canChangeRole || save.isPending;
                    return (
                      <Pressable
                        key={role}
                        onPress={() => setPicked(role)}
                        disabled={disabled}
                        accessibilityRole="radio"
                        accessibilityLabel={ROLE_INFO[role].label}
                        accessibilityState={{ checked: selected, disabled }}
                        style={{
                          flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, padding: 12, borderRadius: 12, borderWidth: 1,
                          borderColor: selected ? colors.primary : colors.borderSubtle,
                          opacity: canChangeRole || selected ? 1 : 0.6,
                        }}
                      >
                        <Ionicons name={selected ? 'radio-button-on' : 'radio-button-off'} size={22} color={selected ? colors.primary : colors.textMuted} />
                        <View style={{ flex: 1 }}>
                          <Typography variant="bodyMd" style={{ fontFamily: 'Inter_600SemiBold' }}>{ROLE_INFO[role].label}</Typography>
                          <Typography variant="bodySmMuted">{ROLE_INFO[role].description}</Typography>
                        </View>
                      </Pressable>
                    );
                  })}
                </Card>

                <Card padded style={{ gap: 12 }}>
                  <TextField
                    label="Reason (optional)"
                    accessibilityLabel="Reason (optional)"
                    placeholder="Other admins can see this"
                    value={reason}
                    onChangeText={setReason}
                    maxLength={300}
                  />
                  {canChangeRole ? (
                    <Button
                      title="Change role"
                      disabled={!picked || picked === account.role}
                      loading={save.isPending}
                      onPress={() => { if (picked) askRole(picked); }}
                    />
                  ) : null}
                  {status === 'disabled' ? (
                    <Button
                      title="Enable account"
                      loading={save.isPending}
                      onPress={() => confirm(`Enable ${name}?`, `They can use the app again as ${roleLabel(account.role)}.`, 'Enable', { enabled: true })}
                    />
                  ) : (
                    <Button
                      title="Disable account"
                      variant="danger"
                      disabled={save.isPending}
                      onPress={() =>
                        confirm(`Disable ${name}?`, 'They will only see their own profile until an admin enables the account again.', 'Disable', { enabled: false }, true)
                      }
                    />
                  )}
                </Card>
              </>
            )}

            <Card padded style={{ gap: 12 }}>
              <Typography variant="headingSm">Changes</Typography>
              {account.changes.length === 0 ? <Typography variant="bodySmMuted">No changes yet.</Typography> : null}
              {account.changes.map(change => (
                <View key={change.id} style={{ borderTopWidth: 1, borderTopColor: colors.borderSubtle, paddingTop: 12, gap: 2 }}>
                  <Typography variant="bodyMd">{describeAccountChange(change)}</Typography>
                  {change.reason ? <Typography variant="bodySm">{change.reason}</Typography> : null}
                  <Typography variant="bodySmMuted">
                    {[change.changed_by_name || 'An admin', new Date(change.created_at).toLocaleString()].join(' • ')}
                  </Typography>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
