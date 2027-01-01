import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';

import AttendanceScreen from '@/components/AttendanceScreen';
import ProfileHeader from '@/components/composite/ProfileHeader';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { Profile } from '@/schemas/profile';
import { getMyProfile, getProfilePhotoSignedUrl } from '@/services/profile';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

function formatDepartment(dept: string | null | undefined): string {
  if (!dept) return 'Not specified';
  return dept.charAt(0).toUpperCase() + dept.slice(1).replace(/_/g, ' ');
}

function getFullName(profile: Profile | null): string {
  if (!profile) return 'Your Profile';
  const first = profile.first_name?.trim() || '';
  const last = profile.last_name?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || profile.email || 'Your Profile';
}

interface HubLink {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}

export default function HubScreen() {
  const { user, token, signOut, isGraduated: authGraduated } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [showAttendance, setShowAttendance] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const isGraduated = authGraduated || profile?.account_verified === 'graduated';

  const loadProfile = useCallback(async () => {
    if (!token) return;
    try {
      const res = await getMyProfile(token);
      setProfile(res.profile);

      if (res.profile.profile_image_path) {
        try {
          const signedResponse = await getProfilePhotoSignedUrl(token, 3600);
          if (signedResponse.url) {
            setProfileImageUrl(signedResponse.url);
            return;
          }
        } catch {
          // Fall back to public URL
        }
      }

      setProfileImageUrl((res.profile.profile_image_url as string) || null);
    } catch {
      // Keep last known profile state
    }
  }, [token]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useFocusEffect(
    useCallback(() => {
      void loadProfile();
    }, [loadProfile]),
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await loadProfile();
    } finally {
      setRefreshing(false);
    }
  }, [loadProfile]);

  if (showAttendance) {
    return <AttendanceScreen onBack={() => setShowAttendance(false)} />;
  }

  const hubLinks: HubLink[] = [
    {
      key: 'yearly-wrap',
      title: 'Yearly Wrap & History',
      subtitle: 'Review your courses, attendance, events, family, and batch history by year.',
      icon: 'sparkles-outline',
      route: '/(main)/hub/yearly-wrap',
    },
    {
      key: 'my-family',
      title: 'My Family',
      subtitle: 'See your family and members.',
      icon: 'people-outline',
      route: '/(main)/hub/my-family',
    },
    {
      key: 'my-courses',
      title: 'My Courses',
      subtitle: 'Browse your enrolled courses and on-demand resources.',
      icon: 'book-outline',
      route: '/(main)/hub/my-courses',
    },
    ...(!isGraduated
      ? [
          {
            key: 'register-course',
            title: 'Register for a Course',
            subtitle: 'See the courses open to your batch, or scan a registration QR.',
            icon: 'add-circle-outline' as const,
            route: '/(main)/hub/register-course',
          },
          {
            key: 'course-invitations',
            title: 'Course Invitations',
            subtitle: 'Accept or decline course registration requests for your batch.',
            icon: 'mail-unread-outline' as const,
            route: '/(main)/hub/course-invitations',
          },
        ]
      : []),
    {
      key: 'scorecard',
      title: 'Attendance Scorecard',
      subtitle: 'Separate figures for your course sessions and events attended.',
      icon: 'stats-chart-outline',
      route: '/(main)/hub/scorecard',
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="My Hub"
        subtitle={isGraduated ? 'Alumni · Read-Only' : 'Profile, courses, family & attendance'}
        icon="person-circle-outline"
        rightActions={
          !isGraduated ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open QR scanner"
              onPress={() => setShowAttendance(true)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.22)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="qr-code" size={22} color="#FFFFFF" />
            </Pressable>
          ) : undefined
        }
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: spacing[4], gap: spacing[3], paddingBottom: 112 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {isGraduated ? (
          <Card style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
            <Typography variant="headingSm" style={{ marginBottom: 4 }}>
              Graduated · Read-Only
            </Typography>
            <Typography variant="bodySmMuted">
              {profile?.graduated_ec_year
                ? `Graduated in ${profile.graduated_ec_year} E.C. Your history and yearly wraps stay available; registration, check-in, and posting are disabled.`
                : 'Your history and yearly wraps stay available; registration, check-in, and posting are disabled.'}
            </Typography>
          </Card>
        ) : null}

        <Card>
          <ProfileHeader
            title={getFullName(profile)}
            subtitle={profile?.email || undefined}
            imageUrl={profileImageUrl}
          />

          <View style={{ marginTop: spacing[4], gap: spacing[3] }}>
            {profile?.email ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Email</Typography>
                  <Typography variant="body">{profile.email}</Typography>
                </View>
              </View>
            ) : null}

            {profile?.phone ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="call-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Phone</Typography>
                  <Typography variant="body">{profile.phone}</Typography>
                </View>
              </View>
            ) : null}

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <Ionicons name="school-outline" size={18} color={colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Member ID & Batch</Typography>
                <Typography variant="body">
                  {formatMemberIdentity(
                    profile?.member_id,
                    profile?.batch_year,
                    profile?.year_of_study,
                    profile?.academic_year,
                  ) || 'Not set — pick your batch in Edit Profile'}
                </Typography>
              </View>
            </View>

            {profile?.department ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="library-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Department</Typography>
                  <Typography variant="body">{formatDepartment(profile.department)}</Typography>
                </View>
              </View>
            ) : null}

            {profile?.role ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="person-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Role</Typography>
                  <Typography variant="body">
                    {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
                  </Typography>
                </View>
              </View>
            ) : null}

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginTop: spacing[2],
                paddingTop: spacing[3],
                borderTopWidth: 1,
                borderTopColor: colors.borderSubtle,
              }}
            >
              <Typography variant="bodySmMuted">Profile Status</Typography>
              <StatusBadge
                label={user?.profileComplete ? 'Complete' : 'Incomplete'}
                tone={user?.profileComplete ? 'success' : 'warning'}
              />
            </View>
          </View>

          <View style={{ marginTop: spacing[4], gap: spacing[2] }}>
            {!isGraduated ? (
              <Button
                title="Edit Profile"
                variant="solid"
                fullWidth
                onPress={() => router.push('/(main)/more/settings/profile' as any)}
              />
            ) : null}
            <Button title="Logout" variant="outline" fullWidth onPress={() => signOut()} />
          </View>
        </Card>

        {hubLinks.map(link => (
          <Card key={link.key} padded={false} style={{ overflow: 'hidden' }}>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={`${link.title}. ${link.subtitle}`}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() => router.push(link.route as any)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 68,
                paddingHorizontal: 16,
                paddingVertical: 12,
                gap: 14,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: colors.primary + '16',
                }}
              >
                <Ionicons name={link.icon} size={22} color={colors.primary} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Typography
                  variant="bodyMd"
                  style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}
                >
                  {link.title}
                </Typography>
                <Typography variant="bodySmMuted" numberOfLines={2}>
                  {link.subtitle}
                </Typography>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </Pressable>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
