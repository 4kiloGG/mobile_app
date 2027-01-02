import React from 'react';
import { useRouter } from 'expo-router';

import AttendanceScreen from '@/components/AttendanceScreen';

/** A page of its own, so the phone's back button and the Hub tab can leave it. */
export default function AttendancePage() {
  const router = useRouter();
  return <AttendanceScreen onBack={() => (router.canGoBack() ? router.back() : router.replace('/(main)/hub' as any))} />;
}
