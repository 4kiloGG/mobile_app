import React, { useState } from 'react';
import { View, Alert } from 'react-native';
import { Card } from '../primitives/Card';
import { Typography } from '../primitives/Typography';
import { Button } from '../primitives/Button';
import { PendingUser, approveUser, rejectUser } from '../../services/admin';
import { useAuth } from '../../contexts/AuthContext';

interface UserApprovalCardProps {
  user: PendingUser;
  onUserApproved: (userId: string) => void;
  onUserRejected: (userId: string) => void;
}

export function UserApprovalCard({ user, onUserApproved, onUserRejected }: UserApprovalCardProps) {
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const { user: currentUser } = useAuth();

  const handleApprove = async () => {
    if (!currentUser?.token) return;
    
    Alert.alert(
      'Approve User',
      `Are you sure you want to approve ${user.first_name} ${user.last_name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: async () => {
            setIsApproving(true);
            try {
              await approveUser(user.user_id, currentUser.token);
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

  return (
    <Card className="mb-4 p-4">
      <View className="flex-row justify-between items-start mb-3">
        <View className="flex-1">
          <Typography variant="heading-md" className="text-gray-900 mb-1">
            {user.first_name} {user.last_name}
          </Typography>
          <Typography variant="body-sm" className="text-gray-600">
            {user.email}
          </Typography>
        </View>
        <View className="bg-yellow-100 px-2 py-1 rounded-full">
          <Typography variant="body-xs" className="text-yellow-800 font-medium">
            Pending
          </Typography>
        </View>
      </View>

      <View className="space-y-2 mb-4">
        <View className="flex-row">
          <Typography variant="body-sm" className="text-gray-500 w-20">
            Phone:
          </Typography>
          <Typography variant="body-sm" className="text-gray-900 flex-1">
            {user.phone}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="body-sm" className="text-gray-500 w-20">
            Dept:
          </Typography>
          <Typography variant="body-sm" className="text-gray-900 flex-1">
            {user.department}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="body-sm" className="text-gray-500 w-20">
            Year:
          </Typography>
          <Typography variant="body-sm" className="text-gray-900 flex-1">
            Year {user.academic_year}
          </Typography>
        </View>
        <View className="flex-row">
          <Typography variant="body-sm" className="text-gray-500 w-20">
            Applied:
          </Typography>
          <Typography variant="body-sm" className="text-gray-900 flex-1">
            {formatDate(user.created_at)}
          </Typography>
        </View>
      </View>

      <View className="flex-row space-x-3">
        <Button
          variant="primary"
          onPress={handleApprove}
          loading={isApproving}
          disabled={isRejecting}
          className="flex-1"
        >
          Approve
        </Button>
        <Button
          variant="secondary"
          onPress={handleReject}
          loading={isRejecting}
          disabled={isApproving}
          className="flex-1"
        >
          Reject
        </Button>
      </View>
    </Card>
  );
}