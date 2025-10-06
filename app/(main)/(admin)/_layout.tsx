import React from 'react';
import { Stack, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { useEffect } from 'react';
import { View } from 'react-native';
import { Typography } from '@/components/primitives/Typography';

export default function AdminLayout() {
  const { isAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isAdmin) {
      try { router.replace('/(main)'); } catch {}
    }
  }, [isAdmin, router]);

  if (!isAdmin) {
    return <View style={{ flex:1, alignItems:'center', justifyContent:'center' }}><Typography variant="bodySmMuted">Redirecting...</Typography></View>;
  }

  return (
    <Stack screenOptions={{ headerShown:false }} />
  );
}
