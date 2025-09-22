import React from 'react';
import { ScrollView, Pressable } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import { useRouter } from 'expo-router';

export default function HubScreen() {
  const { user, signOut } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal:20, paddingTop:56, paddingBottom:72 }}>      
      <Typography variant="headingLg" className="mb-4">My Hub</Typography>
      <Card className="mb-4">
        <Typography variant="body" className="font-inter-semibold text-base mb-1">Profile</Typography>
        <Typography variant="bodySmMuted" className="mb-2">User ID: {user?.id}</Typography>
        <Typography variant="bodySmMuted" className="mb-4">Profile complete: {user?.profileComplete ? 'Yes' : 'No'}</Typography>
        <Button title="Logout" variant="outline" onPress={() => signOut()} />
      </Card>
      <Card className="mb-4">
        <Typography variant="body" className="font-inter-semibold text-base mb-1">My Family</Typography>
        <Typography variant="bodySmMuted" className="mb-2">See your family and members.</Typography>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/family/my-family' as any)}>
          <Typography variant="body" className="text-primary">Open</Typography>
        </Pressable>
      </Card>
      <Card className="mb-4">
        <Typography variant="body" className="font-inter-semibold text-base mb-1">My Courses</Typography>
        <Typography variant="bodySmMuted" className="mb-2">Browse your enrolled courses and recordings.</Typography>
        <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/courses/my-courses' as any)}>
          <Typography variant="body" className="text-primary">Open</Typography>
        </Pressable>
  </Card>
      <Card>
        <Typography variant="body" className="font-inter-semibold text-base mb-2">Coming Soon</Typography>
        <Typography variant="bodySmMuted">Grades, family points, attendance metrics and more.</Typography>
      </Card>
    </ScrollView>
  );
}
