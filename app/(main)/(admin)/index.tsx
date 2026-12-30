import React from 'react';
import { ScrollView, View, Pressable, RefreshControl } from 'react-native';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { Button } from '@/components/primitives/Button';
import { spacing } from '@/theme/spacing';
import { useRouter } from 'expo-router';
import SectionHeader from '@/components/admin/SectionHeader';
import StatCard from '@/components/admin/StatCard';
import QuickActions from '@/components/admin/QuickActions';
import { useAdminStats } from '@/hooks/useAdminStats';

export default function AdminDashboard() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const stats = useAdminStats();
  const value = (count?: number) => count ?? (stats.isPending ? '…' : '—');
  const kpis = [
    { label: 'Pending approvals', value: value(stats.data?.pending_approvals) },
    { label: 'Draft posts', value: value(stats.data?.draft_blog_posts) },
    { label: 'Upcoming events (7d)', value: value(stats.data?.events_next_7_days) },
    { label: 'Active students', value: value(stats.data?.active_students) },
    { label: 'Waiting family leave requests', value: value(stats.data?.family_leave_requests_waiting) },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingHorizontal: spacing[5], paddingTop: spacing[8], paddingBottom: spacing[10] }}
      refreshControl={
        <RefreshControl refreshing={stats.isRefetching} onRefresh={() => void stats.refetch()} />
      }
    >
      <SectionHeader
        title="Admin dashboard"
        subtitle="Quick actions and key stats at a glance"
      />

      {/* KPI strip */}
      <View style={{ flexDirection: 'row', gap: spacing[3], marginBottom: spacing[5], flexWrap: 'wrap' }}>
        {kpis.map((k) => (
          <View key={k.label} style={{ flexBasis: '48%', flexGrow: 1 }}>
            <StatCard label={k.label} value={k.value} />
          </View>
        ))}
      </View>

      {stats.isError && !stats.data ? (
        <Card padded style={{ marginBottom: spacing[5], gap: spacing[2] }}>
          <Typography variant="bodySm" style={{ color: colors.statusError }}>
            Could not load dashboard stats. {stats.error.message}
          </Typography>
          <Button title="Retry" variant="outline" onPress={() => void stats.refetch()} />
        </Card>
      ) : null}

      {/* Quick actions */}
      <QuickActions />

      {/* Primary tiles (2-up grid on wrap) */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3], marginTop: spacing[6] }}>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/pending-users')}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Pending User Approvals</Typography>
              <Typography variant="bodySmMuted">Review and approve new user registrations.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/students')}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Students</Typography>
              <Typography variant="bodySmMuted">Search and filter students; export CSV.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/courses')}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Course Manager</Typography>
              <Typography variant="bodySmMuted">Create courses, enroll students, upload & batch resources.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/repeat-requests' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Repeat Requests</Typography>
              <Typography variant="bodySmMuted">Review student requests to repeat a year.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/graduation' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Graduation</Typography>
              <Typography variant="bodySmMuted">Configure program length, graduate eligible students, or reinstate.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/semesters' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Semesters</Typography>
              <Typography variant="bodySmMuted">Set semester dates per E.C. year and auto-complete expired runs.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/attendance-analytics' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Attendance Analytics</Typography>
              <Typography variant="bodySmMuted">Separate course and event attendance figures by year and batch.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/family-change-requests' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Family Change Requests</Typography>
              <Typography variant="bodySmMuted">Review requests to change or join a family and assign one.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/allocation-preview' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Family Allocation</Typography>
              <Typography variant="bodySmMuted">Preview and assign unassigned students to families.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/leave-requests' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Family Leave Requests</Typography>
              <Typography variant="bodySmMuted">Review leader responses and approve or reopen leave requests.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/event-types' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Event Types</Typography>
              <Typography variant="bodySmMuted">Manage fellowship event types for consistent tracking.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/reports' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Reports</Typography>
              <Typography variant="bodySmMuted">Generate & archive PDF, CSV, and Excel reports with Amharic support and stamp footers.</Typography>
            </Card>
          </Pressable>
        </View>
        <View style={{ flexBasis: '48%', flexGrow: 1 }}>
          <Pressable onPress={() => router.push('/(main)/(admin)/broadcast' as any)}>
            <Card>
              <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Admin Broadcast</Typography>
              <Typography variant="bodySmMuted">Send an announcement to selected users and review recent delivery history.</Typography>
            </Card>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}
