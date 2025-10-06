import React, { useState } from 'react';
import { View, ScrollView, Alert } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { Button } from '@/components/primitives/Button';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useExpoNotifications } from '@/contexts/ExpoNotificationContext';
import { useNotifications } from '@/contexts/NotificationContext';

export default function PushTestScreen() {
  const { colors } = useThemeTokens();
  const { user, isAdmin } = useAuth();
  const { 
    isInitialized, 
    hasPermission, 
    isRegistered, 
    deviceToken,
    initialize,
    requestPermissions,
    registerDevice,
    testPushNotification 
  } = useExpoNotifications();
  const { unreadCount } = useNotifications();
  
  const [loading, setLoading] = useState(false);

  const handleInitialize = async () => {
    setLoading(true);
    try {
      const success = await initialize();
      Alert.alert(
        'Initialize Result',
        success ? 'Initialization successful!' : 'Initialization failed',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPermissions = async () => {
    setLoading(true);
    try {
      const granted = await requestPermissions();
      Alert.alert(
        'Permission Result',
        granted ? 'Permission granted!' : 'Permission denied',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterDevice = async () => {
    setLoading(true);
    try {
      const success = await registerDevice();
      Alert.alert(
        'Registration Result',
        success ? 'Device registered successfully!' : 'Registration failed',
        [{ text: 'OK' }]
      );
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleTestPush = async () => {
    if (!isAdmin) {
      Alert.alert('Admin Required', 'Only admins can send test notifications');
      return;
    }

    setLoading(true);
    try {
      await testPushNotification(
        'Test Notification',
        'This is a test push notification from the mobile app!',
        {
          type: 'system',
          action_url: '/(main)/more/push-test',
          notification_id: 'test-123'
        }
      );
      Alert.alert('Success', 'Test notification sent!');
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: boolean) => status ? colors.forest : colors.danger;
  const getStatusText = (status: boolean) => status ? '✅' : '❌';

  return (
    <ScrollView 
      style={{ flex: 1, backgroundColor: colors.bg }} 
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 56, paddingBottom: 72 }}
    >
      <Typography variant="headingLg" className="mb-6 font-inter-semibold">
        Push Notification Test
      </Typography>

      {/* Status Cards */}
      <Card className="mb-4" padded>
        <Typography variant="body" className="mb-3">System Status</Typography>
        
        <View className="space-y-2">
          <View className="flex-row justify-between items-center">
            <Typography>Initialized</Typography>
            <Typography style={{ color: getStatusColor(isInitialized) }}>
              {getStatusText(isInitialized)}
            </Typography>
          </View>
          
          <View className="flex-row justify-between items-center">
            <Typography>Has Permission</Typography>
            <Typography style={{ color: getStatusColor(hasPermission) }}>
              {getStatusText(hasPermission)}
            </Typography>
          </View>
          
          <View className="flex-row justify-between items-center">
            <Typography>Device Registered</Typography>
            <Typography style={{ color: getStatusColor(isRegistered) }}>
              {getStatusText(isRegistered)}
            </Typography>
          </View>
          
          <View className="flex-row justify-between items-center">
            <Typography>Unread Count</Typography>
            <Typography style={{ color: colors.forest }}>
              {unreadCount}
            </Typography>
          </View>
        </View>
      </Card>

      {/* User Info */}
      <Card className="mb-4" padded>
        <Typography variant="body" className="mb-3">User Info</Typography>
        
        <View className="space-y-2">
          <View className="flex-row justify-between items-center">
            <Typography>User ID</Typography>
            <Typography variant="bodySmMuted" numberOfLines={1} className="flex-1 text-right ml-2">
              {user?.id || 'Not logged in'}
            </Typography>
          </View>
          
          <View className="flex-row justify-between items-center">
            <Typography>Role</Typography>
            <Typography variant="bodySmMuted">
              {user?.role || 'Unknown'}
            </Typography>
          </View>
          
          <View className="flex-row justify-between items-center">
            <Typography>Is Admin</Typography>
            <Typography style={{ color: getStatusColor(isAdmin) }}>
              {getStatusText(isAdmin)}
            </Typography>
          </View>
        </View>
      </Card>

      {/* Device Token */}
      {deviceToken && (
        <Card className="mb-4" padded>
          <Typography variant="body" className="mb-3">Device Token</Typography>
          <Typography variant="bodySmMuted" numberOfLines={3}>
            {deviceToken}
          </Typography>
        </Card>
      )}

      {/* Action Buttons */}
      <View className="space-y-3">
        <Button
          title="Initialize Push Notifications"
          onPress={handleInitialize}
          loading={loading}
          disabled={loading}
        />

        <Button
          title="Request Permissions"
          onPress={handleRequestPermissions}
          loading={loading}
          disabled={loading}
          variant="solid"
        />
        
        <Button
          title="Register device"
          onPress={handleRegisterDevice}
          loading={loading}
          disabled={loading || !hasPermission}
          variant="solid"
        />
          
        {isAdmin && (
          <Button
            title="Send Test Push (Admin Only)"
            onPress={handleTestPush}
            loading={loading}
            disabled={loading || !isRegistered}
            variant="danger"
          />
        )}
      </View>

      {/* Instructions */}
      <Card className="mt-6" padded>
        <Typography variant="body" className="mb-3">Instructions</Typography>
        <Typography variant="bodySmMuted" className="leading-relaxed">
          1. Tap "Initialize Push Notifications" to set up the system{'\n'}
          2. If needed, tap "Request Permissions" to get notification access{'\n'}
          3. Tap "Register Device" to register with the backend{'\n'}
          4. If you're an admin, you can send a test notification{'\n'}
          5. Test both foreground and background notification handling
        </Typography>
      </Card>
    </ScrollView>
  );
}