import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/primitives/Button';
import { Typography } from '../../components/primitives/Typography';
import { useRouter } from 'expo-router';

export default function MainIndex() {
  const { signOut, user } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (user && !user.profileComplete) {
      router.replace('/(onboarding)/complete-profile');
    }
  }, [user, router]);
  return (
    <View className="flex-1 items-center justify-center px-6">
      <Typography variant="headingLg" className="mb-4 text-center">Welcome{user ? `, ${user?.id}` : ''}!</Typography>
      <Button title="Logout" variant="outline" onPress={() => signOut()} className="w-full" />
    </View>
  );
}
