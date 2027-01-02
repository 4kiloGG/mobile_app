import React from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

import QuickActions from '@/components/admin/QuickActions';
import StatCard from '@/components/admin/StatCard';
import { LoadError } from '@/components/composite/LoadError';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useAdminStats } from '@/hooks/useAdminStats';
import { spacing } from '@/theme/spacing';
import { canOpenAdminSection } from '@/utils/staff-access';

interface AdminTile {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}

const ADMIN_TILES: AdminTile[] = [
  {
    key: 'pending-users',
    title: 'Pending User Approvals',
    subtitle: 'Review and approve new user registrations.',
    icon: 'person-add-outline',
    route: '/pending-users',
  },
  {
    key: 'students',
    title: 'Students',
    subtitle: 'Find people, change roles, disable accounts; export CSV.',
    icon: 'people-outline',
    route: '/students',
  },
  {
    key: 'courses',
    title: 'Course Manager',
    subtitle: 'Courses, attendance QR codes, quizzes & recordings.',
    icon: 'school-outline',
    route: '/(main)/(admin)/courses',
  },
  {
    key: 'families',
    title: 'Families',
    subtitle: 'Browse families and filter by apostle.',
    icon: 'home-outline',
    route: '/(main)/(admin)/families',
  },
  {
    key: 'repeat-requests',
    title: 'Repeat Requests',
    subtitle: 'Review student requests to repeat a year.',
    icon: 'refresh-outline',
    route: '/(main)/(admin)/repeat-requests',
  },
  {
    key: 'graduation',
    title: 'Graduation',
    subtitle: 'Configure program length, graduate eligible students, or reinstate.',
    icon: 'ribbon-outline',
    route: '/(main)/(admin)/graduation',
  },
  {
    key: 'semesters',
    title: 'Semesters',
    subtitle: 'Set semester dates per E.C. year and auto-complete expired runs.',
    icon: 'calendar-outline',
    route: '/(main)/(admin)/semesters',
  },
  {
    key: 'attendance-analytics',
    title: 'Attendance Analytics',
    subtitle: 'Separate course and event attendance figures by year and batch.',
    icon: 'stats-chart-outline',
    route: '/(main)/(admin)/attendance-analytics',
  },
  {
    key: 'family-change-requests',
    title: 'Family Change Requests',
    subtitle: 'Review requests to change or join a family and assign one.',
    icon: 'swap-horizontal-outline',
    route: '/(main)/(admin)/family-change-requests',
  },
  {
    key: 'allocation-preview',
    title: 'Family Allocation',
    subtitle: 'Preview and assign unassigned students to families.',
    icon: 'git-network-outline',
    route: '/(main)/(admin)/allocation-preview',
  },
  {
    key: 'leave-requests',
    title: 'Family Leave Requests',
    subtitle: 'Review leader responses and approve or reject leave requests.',
    icon: 'exit-outline',
    route: '/(main)/(admin)/leave-requests',
  },
  {
    key: 'event-types',
    title: 'Event Types',
    subtitle: 'Manage fellowship event types for consistent tracking.',
    icon: 'pricetags-outline',
    route: '/(main)/(admin)/event-types',
  },
  {
    key: 'reports',
    title: 'Reports',
    subtitle: 'Generate & archive PDF, CSV, and Excel reports with Amharic support.',
    icon: 'document-text-outline',
    route: '/(main)/(admin)/reports',
  },
  {
    key: 'broadcast',
    title: 'Admin Broadcast',
    subtitle: 'Send an announcement to selected users and view delivery history.',
    icon: 'megaphone-outline',
    route: '/(main)/(admin)/broadcast',
  },
];

export default function AdminDashboard() {
  const { colors } = useThemeTokens();
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const stats = useAdminStats();
  const tiles = ADMIN_TILES.filter(tile => canOpenAdminSection(user?.role, tile.key));
  const value = (count?: number) => count ?? (stats.isPending ? '…' : '—');
  const kpis = [
    { label: 'Pending approvals', value: value(stats.data?.pending_approvals) },
    { label: 'Draft posts', value: value(stats.data?.draft_blog_posts) },
    { label: 'Upcoming events (7d)', value: value(stats.data?.events_next_7_days) },
    { label: 'Active students', value: value(stats.data?.active_students) },
    { label: 'Waiting family leave requests', value: value(stats.data?.family_leave_requests_waiting) },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title={isAdmin ? 'Admin Dashboard' : 'Staff Tools'}
        subtitle={isAdmin ? 'Key stats, approvals & fellowship tools' : 'Courses and attendance'}
        icon="shield-checkmark-outline"
        onBack={typeof router?.back === 'function' ? () => router.back() : undefined}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: spacing[4],
          paddingTop: spacing[4],
          paddingBottom: 112,
        }}
        refreshControl={
          <RefreshControl
            refreshing={stats.isRefetching}
            onRefresh={() => void stats.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Figures and quick actions are admin only, like the endpoints behind them. */}
        {isAdmin ? (<>
        <View style={{ flexDirection: 'row', gap: spacing[3], marginBottom: spacing[4], flexWrap: 'wrap' }}>
          {kpis.map(k => (
            <View key={k.label} style={{ flexBasis: '46%', flexGrow: 1 }}>
              <StatCard label={k.label} value={k.value} />
            </View>
          ))}
        </View>

        {stats.isError && !stats.data ? (
          <View style={{ marginBottom: spacing[4] }}>
            <LoadError
              message={`Could not load dashboard stats. ${stats.error.message}`}
              onRetry={() => void stats.refetch()}
            />
          </View>
        ) : null}

        <QuickActions />
        </>) : null}

        {/* Accessible 2-column tool grid */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3], marginTop: spacing[5] }}>
          {tiles.map(tile => (
            <View key={tile.key} style={{ flexBasis: '46%', flexGrow: 1 }}>
              <Card padded={false} style={{ overflow: 'hidden' }}>
                <Pressable
                  cssInterop={false}
                  accessibilityRole="button"
                  accessibilityLabel={`${tile.title}. ${tile.subtitle}`}
                  android_ripple={{ color: colors.surfacePressed }}
                  onPress={() => router.push(tile.route as any)}
                  style={({ pressed }) => ({
                    minHeight: 112,
                    padding: 14,
                    gap: 8,
                    backgroundColor: pressed ? colors.surfaceHover : 'transparent',
                  })}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: colors.primary + '16',
                    }}
                  >
                    <Ionicons name={tile.icon} size={20} color={colors.primary} />
                  </View>
                  <Typography
                    variant="headingSm"
                    style={{ color: colors.charcoal, fontSize: 15 }}
                  >
                    {tile.title}
                  </Typography>
                  <Typography variant="bodySmMuted" numberOfLines={3}>
                    {tile.subtitle}
                  </Typography>
                </Pressable>
              </Card>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
