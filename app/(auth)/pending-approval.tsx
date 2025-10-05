import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Button } from '../../components/primitives/Button';
import { Typography } from '../../components/primitives/Typography';
import { useAuth } from '../../contexts/AuthContext';
import { PendingApprovalError } from '../../services/auth';

export default function PendingApprovalScreen() {
  const [isRetrying, setIsRetrying] = useState(false);
  const { signIn } = useAuth();
  const router = useRouter();

  const handleRetryLogin = async () => {
    // Get stored credentials if available (you might want to store email temporarily)
    Alert.alert(
      'Retry Login',
      'Please enter your credentials again to check if your account has been approved.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Go to Login',
          onPress: () => router.replace('/(auth)/login'),
        },
      ]
    );
  };

  return (
    <View className="flex-1 bg-white px-6">
      {/* Header */}
      <View className="flex-1 justify-center items-center">
        {/* Icon or illustration would go here */}
        <View className="w-20 h-20 bg-yellow-100 rounded-full mb-6 items-center justify-center">
          <Text className="text-yellow-600 text-3xl">⏳</Text>
        </View>

        <Typography variant="headingLg" className="text-center mb-4 text-gray-900">
          Account Pending Approval
        </Typography>

        <Typography variant="body" className="text-center text-gray-600 mb-8 leading-6">
          Your account registration was successful! Please wait patiently while our administrators review and approve your account.
        </Typography>

        <Typography variant="body" className="text-center text-gray-500 mb-8">
          You will be able to access the app once your account is approved. This usually takes 1-2 business days.
        </Typography>
      </View>

      {/* Actions */}
      <View className="pb-8">
        <View className="mb-4">
          <Button
            title="Check Approval Status"
            variant="outline"
            onPress={handleRetryLogin}
            disabled={isRetrying}
          />
        </View>

        <Button
          title="Back to Login"
          variant="solid"
          onPress={() => router.replace('/(auth)/login')}
        />
      </View>
    </View>
  );
}