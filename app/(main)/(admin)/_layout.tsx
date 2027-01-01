import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';

import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { canOpenAdminSection } from '@/utils/staff-access';

export default function AdminLayout() {
  const { user } = useAuth();
  const router = useRouter();
  const segments = useSegments() as string[];
  const inAdminArea = segments.includes('(admin)');
  const section = segments[segments.indexOf('(admin)') + 1];
  const allowed = canOpenAdminSection(user?.role, inAdminArea ? section : undefined);

  useEffect(() => {
    if (!allowed) router.replace('/(main)');
  }, [allowed, router]);

  if (!allowed) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Typography variant="bodySmMuted">Redirecting...</Typography>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
