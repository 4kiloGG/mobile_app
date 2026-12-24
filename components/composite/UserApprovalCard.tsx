import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { Card } from '../primitives/Card';
import { Typography } from '../primitives/Typography';
import { Button } from '../primitives/Button';
import Select from '../primitives/Select';
import { PendingUser, approveUser, rejectUser } from '../../services/admin';
import { useAuth } from '../../contexts/AuthContext';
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
  const { user: currentUser } = useAuth();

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

    Alert.prompt(
      'Reject User',
      `Enter a reason for rejecting ${user.first_name} ${user.last_name} (optional):`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async (reason) => {
            setIsRejecting(true);
            try {
              await rejectUser(user.user_id, reason || '', currentUser.token);
              onUserRejected(user.user_id);
              Alert.alert('Success', 'User rejected successfully');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to reject user');
            } finally {
              setIsRejecting(false);
            }
          },
        },
      ],
      'plain-text'
    );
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
          <Typography variant="headingLg" className="text-gray-900 mb-1">
            {user.first_name} {user.last_name}
          </Typography>
          <Typography variant="bodySm" className="text-gray-600">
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
          <Typography variant="bodySm" className="text-gray-500 w-20">
            Phone:
          </Typography>
          <Typography variant="bodySm" className="text-gray-900 flex-1">
            {user.phone || 'Not provided'}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySm" className="text-gray-500 w-20">
            Dept:
          </Typography>
          <Typography variant="bodySm" className="text-gray-900 flex-1">
            {user.department || 'Not specified'}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySm" className="text-gray-500 w-20">
            Batch:
          </Typography>
          <Typography variant="bodySm" className="text-gray-900 flex-1">
            {batchLabel}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="bodySm" className="text-gray-500 w-20">
            Applied:
          </Typography>
          <Typography variant="bodySm" className="text-gray-900 flex-1">
            {formatDate(user.created_at)}
          </Typography>
        </View>
      </View>

      <View className="mb-4">
        <Typography variant="bodySm" className="text-gray-500 mb-1">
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
          onPress={handleReject}
          loading={isRejecting}
          disabled={isApproving}
        />
      </View>
    </Card>
  );
}
