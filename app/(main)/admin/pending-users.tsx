import React, { useState, useEffect, useCallback } from 'react';
import { View, ScrollView, RefreshControl, Alert } from 'react-native';
import { Stack } from 'expo-router';
import { Typography } from '../../../components/primitives/Typography';
import { Button } from '../../../components/primitives/Button';
import { UserApprovalCard } from '../../../components/composite/UserApprovalCard';
import { getPendingUsers, PendingUser } from '../../../services/admin';
import { useAuth } from '../../../contexts/AuthContext';

export default function PendingUsersScreen() {
  const [pendingUsers, setPendingUsers] = useState<PendingUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();

  const fetchPendingUsers = useCallback(async (isRefresh = false) => {
    if (!user?.token) return;

    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const users = await getPendingUsers(user.token);
      setPendingUsers(users);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to fetch pending users');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.token]);

  useEffect(() => {
    fetchPendingUsers();
  }, [fetchPendingUsers]);

  const handleUserApproved = useCallback((userId: string) => {
    setPendingUsers(prev => prev.filter(u => u.user_id !== userId));
  }, []);

  const handleUserRejected = useCallback((userId: string) => {
    setPendingUsers(prev => prev.filter(u => u.user_id !== userId));
  }, []);

  const handleRefresh = useCallback(() => {
    fetchPendingUsers(true);
  }, [fetchPendingUsers]);

  if (loading && !refreshing) {
    return (
      <View className="flex-1 bg-white">
        <Stack.Screen 
          options={{ 
            title: 'Pending Approvals',
            headerStyle: { backgroundColor: '#03291F' },
            headerTintColor: '#fff',
          }} 
        />
        <View className="flex-1 justify-center items-center">
          <Typography variant="body-lg" className="text-gray-500">
            Loading pending users...
          </Typography>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      <Stack.Screen 
        options={{ 
          title: 'Pending Approvals',
          headerStyle: { backgroundColor: '#03291F' },
          headerTintColor: '#fff',
        }} 
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Header */}
        <View className="mb-6">
          <Typography variant="heading-lg" className="text-gray-900 mb-2">
            User Approval Requests
          </Typography>
          <Typography variant="body-md" className="text-gray-600">
            Review and approve new user registrations
          </Typography>
          
          {/* Stats */}
          <View className="flex-row items-center mt-3">
            <View className="bg-yellow-100 px-3 py-1 rounded-full">
              <Typography variant="body-sm" className="text-yellow-800 font-medium">
                {pendingUsers.length} pending
              </Typography>
            </View>
          </View>
        </View>

        {/* Content */}
        {pendingUsers.length === 0 ? (
          <View className="flex-1 justify-center items-center py-12">
            <View className="w-16 h-16 bg-green-100 rounded-full mb-4 items-center justify-center">
              <Typography className="text-green-600 text-2xl">✓</Typography>
            </View>
            <Typography variant="heading-md" className="text-gray-900 mb-2">
              All caught up!
            </Typography>
            <Typography variant="body-md" className="text-gray-500 text-center mb-4">
              No pending user approvals at the moment.
            </Typography>
            <Button
              variant="secondary"
              onPress={handleRefresh}
              className="mt-2"
            >
              Refresh
            </Button>
          </View>
        ) : (
          <View>
            {pendingUsers.map((user) => (
              <UserApprovalCard
                key={user.user_id}
                user={user}
                onUserApproved={handleUserApproved}
                onUserRejected={handleUserRejected}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}