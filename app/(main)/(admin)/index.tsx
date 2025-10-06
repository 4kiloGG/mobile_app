import React from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { spacing } from '@/theme/spacing';
import { useRouter } from 'expo-router';

export default function AdminDashboard() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  
  console.log('AdminDashboard: Component is rendering');
  
  return (
    <ScrollView style={{ flex:1, backgroundColor: '#FF0000' }} contentContainerStyle={{ paddingHorizontal: spacing[5], paddingTop: spacing[10], paddingBottom: spacing[10] }}>
      <Typography variant="headingLg" style={{ marginBottom: spacing[4], color: '#FFFFFF' }}>🛡️ ADMIN DASHBOARD - YOU ARE HERE! 🛡️</Typography>
      <View style={{ gap: spacing[4] }}>
        <Pressable onPress={() => router.push('/pending-users')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Pending User Approvals</Typography>
            <Typography variant="bodySmMuted">Review and approve new user registrations.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/candidate-selection')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Leader Candidates</Typography>
            <Typography variant="bodySmMuted">Select mothers, fathers, apostles.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/students')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Students</Typography>
            <Typography variant="bodySmMuted">Search and filter students; export CSV.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/allocation-preview')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Allocation Preview</Typography>
            <Typography variant="bodySmMuted">Preview annual freshman allocation.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/families')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Families</Typography>
            <Typography variant="bodySmMuted">Browse families and view members.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/auto-shuffle')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Auto-Shuffle</Typography>
            <Typography variant="bodySmMuted">Auto-assign all unassigned freshmen and new leaders to new families.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/leave-requests')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Leave Requests</Typography>
            <Typography variant="bodySmMuted">Review and approve/cancel family leave requests.</Typography>
          </Card>
        </Pressable>
        <Pressable onPress={() => router.push('/courses/admin-course-manager')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Course Manager</Typography>
            <Typography variant="bodySmMuted">Create courses, enroll students, upload & batch recordings.</Typography>
          </Card>
        </Pressable>
        {/* Future: Assign New Student */}
        <Card>
          <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Assign New Student</Typography>
          <Typography variant="bodySmMuted">Coming soon.</Typography>
        </Card>
      </View>
    </ScrollView>
  );
}
