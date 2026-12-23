import React from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../../components/primitives/Button';
import { Typography } from '../../components/primitives/Typography';
import { useAuth } from '../../contexts/AuthContext';

export default function PendingApprovalScreen() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const status = user?.accountStatus ?? 'pending';

  const copy =
    status === 'rejected'
      ? {
          icon: '⛔',
          badgeClass: 'bg-red-100',
          iconClass: 'text-red-600',
          title: 'Account Rejected',
          body: 'Your account registration was rejected. Please contact support.',
          subtext: 'If you believe this is a mistake, reach out to an administrator.',
        }
      : status === 'disabled'
        ? {
            icon: '🚫',
            badgeClass: 'bg-red-100',
            iconClass: 'text-red-600',
            title: 'Account Blocked',
            body: 'Your account has been disabled. Please contact an administrator.',
            subtext: 'You will not be able to access the app until your account is re-enabled.',
          }
        : status === 'inactive'
          ? {
              icon: '⏳',
              badgeClass: 'bg-yellow-100',
              iconClass: 'text-yellow-600',
              title: 'Account Not Active',
              body: 'Your account is pending approval or has been restricted by an administrator. Please wait for approval or contact support.',
              subtext: 'Once your account is active, you can sign in again to continue.',
            }
          : {
              icon: '⏳',
              badgeClass: 'bg-yellow-100',
              iconClass: 'text-yellow-600',
              title: 'Account Pending Approval',
              body: 'Your account registration was successful! Please wait patiently while our administrators review and approve your account.',
              subtext: 'You will be able to access the app once your account is approved. This usually takes 1-2 business days.',
            };

  const handleBackToLogin = async () => {
    try {
      await signOut();
    } catch {
      router.replace('/(auth)/login');
    }
  };

  const handleRetryLogin = () => {
    Alert.alert(
      'Check Account Status',
      'Please enter your credentials again to check if your account is active.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Go to Login', onPress: () => void handleBackToLogin() },
      ]
    );
  };

  return (
    <View className="flex-1 bg-white px-6">
      <View className="flex-1 justify-center items-center">
        <View className={`w-20 h-20 ${copy.badgeClass} rounded-full mb-6 items-center justify-center`}>
          <Text className={`${copy.iconClass} text-3xl`}>{copy.icon}</Text>
        </View>

        <Typography variant="headingLg" className="text-center mb-4 text-gray-900">
          {copy.title}
        </Typography>

        <Typography variant="body" className="text-center text-gray-600 mb-8 leading-6">
          {copy.body}
        </Typography>

        <Typography variant="body" className="text-center text-gray-500 mb-8">
          {copy.subtext}
        </Typography>
      </View>

      <View className="pb-8">
        <View className="mb-4">
          <Button
            title="Check Approval Status"
            variant="outline"
            onPress={handleRetryLogin}
          />
        </View>

        <Button
          title="Back to Login"
          variant="solid"
          onPress={() => void handleBackToLogin()}
        />
      </View>
    </View>
  );
}
