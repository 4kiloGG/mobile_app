import React, { useState } from 'react';
import { Alert, Modal, TextInput, View } from 'react-native';
import { Card } from '../primitives/Card';
import { Typography } from '../primitives/Typography';
import { Button } from '../primitives/Button';
import Select from '../primitives/Select';
import { PendingUser, approveUser, rejectUser } from '../../services/admin';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeTokens } from '../../contexts/ThemeContext';
import { errorMessage } from '@/utils/error-message';
import { formatBatchAndYear, getBatchYearOptions } from '@/utils/ethiopian-calendar';

interface UserApprovalCardProps {
  user: PendingUser;
  onUserApproved: (userId: string) => void;
  onUserRejected: (userId: string) => void;
}

const batchYearOptions = getBatchYearOptions();

export function UserApprovalCard({ user, onUserApproved, onUserRejected }: UserApprovalCardProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [selectedBatch, setSelectedBatch] = useState<string | null>(
    user.batch_year != null ? String(user.batch_year) : null
  );
  // Alert.prompt only exists on iOS, so the reason is asked for in our own dialog.
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const { user: currentUser } = useAuth();
  const { colors } = useThemeTokens();

  const handleApprove = async () => {
    if (!currentUser?.token) return;
    const confirmedBatch = selectedBatch ? Number(selectedBatch) : undefined;
    const batchNote = confirmedBatch ? ` (Batch ${confirmedBatch})` : '';

    Alert.alert(
      'Approve User',
      `Are you sure you want to approve ${user.first_name} ${user.last_name}${batchNote}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: async () => {
            setIsApproving(true);
            try {
              await approveUser(
                user.user_id,
                currentUser.token,
                confirmedBatch ? { batch_year: confirmedBatch } : undefined
              );
              onUserApproved(user.user_id);
              Alert.alert('Success', 'User approved successfully');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to approve user');
            } finally {
              setIsApproving(false);
            }
          },
        },
      ]
    );
  };

  const handleReject = async () => {
    if (!currentUser?.token) return;
    setIsRejecting(true);
    try {
      await rejectUser(user.user_id, rejectReason.trim(), currentUser.token);
      setShowReject(false);
      onUserRejected(user.user_id);
      Alert.alert('Rejected', `${user.first_name} ${user.last_name} was rejected.`);
    } catch (error) {
      Alert.alert('Error', errorMessage(error, 'Failed to reject user'));
    } finally {
      setIsRejecting(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const batchLabel = formatBatchAndYear(user.batch_year, user.year_of_study, user.academic_year) || 'Not specified';

  return (
    <Card className="mb-4 p-4">
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-1">
          <Typography variant="headingLg" className="mb-1">
            {user.first_name} {user.last_name}
          </Typography>
          <Typography variant="bodySmMuted">
            {user.email}
          </Typography>
        </View>
        <View className="bg-yellow-100 px-2 py-1 rounded-full">
          <Typography variant="bodySm" className="text-yellow-800 font-medium">
            Pending
          </Typography>
        </View>
      </View>

      <View className="space-y-2 mb-4">
        <View className="flex-row">
          <Typography variant="bodySmMuted" className="w-20">
            Phone:
          </Typography>
          <Typography variant="bodySm" className="flex-1">
            {user.phone || 'Not provided'}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySmMuted" className="w-20">
            Dept:
          </Typography>
          <Typography variant="bodySm" className="flex-1">
            {user.department || 'Not specified'}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySmMuted" className="w-20">
            Batch:
          </Typography>
          <Typography variant="bodySm" className="flex-1">
            {batchLabel}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySmMuted" className="w-20">
            Applied:
          </Typography>
          <Typography variant="bodySm" className="flex-1">
            {formatDate(user.created_at)}
          </Typography>
        </View>
      </View>

      <View className="mb-4">
        <Typography variant="bodySmMuted" className="mb-1">
          Confirm Batch on Approval
        </Typography>
        <Select
          value={selectedBatch}
          options={batchYearOptions}
          onChange={setSelectedBatch}
          placeholder="Select batch year (optional)"
        />
      </View>

      <View className="flex-row space-x-3">
        <Button
          title="Approve"
          variant="solid"
          onPress={handleApprove}
          loading={isApproving}
          disabled={isRejecting}
        />
        <Button
          title="Reject"
          variant="outline"
          onPress={() => setShowReject(true)}
          loading={isRejecting}
          disabled={isApproving}
        />
      </View>

      <Modal transparent visible={showReject} animationType="fade" onRequestClose={() => setShowReject(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ backgroundColor: colors.surfaceElevated, borderRadius: 16, padding: 20, gap: 12 }}>
            <Typography variant="headingSm">{`Reject ${user.first_name} ${user.last_name}?`}</Typography>
            <TextInput
              accessibilityLabel="Reason for rejecting (optional)"
              placeholder="Reason (optional)"
              placeholderTextColor={colors.textPlaceholder}
              value={rejectReason}
              onChangeText={setRejectReason}
              multiline
              style={{
                minHeight: 80,
                textAlignVertical: 'top',
                borderWidth: 1,
                borderColor: colors.borderSubtle,
                borderRadius: 8,
                padding: 12,
                color: colors.charcoal,
                backgroundColor: colors.surface,
              }}
            />
            <Button title="Reject user" variant="danger" onPress={handleReject} loading={isRejecting} />
            <Button title="Cancel" variant="ghost" onPress={() => setShowReject(false)} disabled={isRejecting} />
          </View>
        </View>
      </Modal>
    </Card>
  );
}
