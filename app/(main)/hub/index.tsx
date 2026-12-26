import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import { useRouter } from 'expo-router';
import AttendanceScreen from '@/components/AttendanceScreen';
import ProfileHeader from '@/components/composite/ProfileHeader';
import { getMyProfile, getProfilePhotoSignedUrl } from '@/services/profile';
import { useFocusEffect } from '@react-navigation/native';
import type { Profile } from '@/schemas/profile';
import { formatMemberIdentity } from '@/utils/ethiopian-calendar';

// Helper function to format academic year
function formatAcademicYear(year: string | null | undefined): string {
  if (!year) return 'Not specified';
  return year.charAt(0).toUpperCase() + year.slice(1).replace(/_/g, ' ');
}

// Helper function to format department
function formatDepartment(dept: string | null | undefined): string {
  if (!dept) return 'Not specified';
  return dept.charAt(0).toUpperCase() + dept.slice(1).replace(/_/g, ' ');
}

// Helper function to get full name
function getFullName(profile: Profile | null): string {
  if (!profile) return 'Your Profile';
  const first = profile.first_name?.trim() || '';
  const last = profile.last_name?.trim() || '';
  const fullName = `${first} ${last}`.trim();
  return fullName || profile.email || 'Your Profile';
}

export default function HubScreen() {
  const { user, token, signOut, isGraduated: authGraduated } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();
  const [showAttendance, setShowAttendance] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const isGraduated = authGraduated || profile?.account_verified === 'graduated';

  const loadProfile = useCallback(async () => {
    if (!token) return;
    try {
      const res = await getMyProfile(token);
      setProfile(res.profile);

      // Try to get signed URL if profile has an image path (more reliable than public URL)
      if (res.profile.profile_image_path) {
        try {
          const signedResponse = await getProfilePhotoSignedUrl(token, 3600);
          if (signedResponse.url) {
            setProfileImageUrl(signedResponse.url);
            return;
          }
        } catch (signedErr) {
          console.warn('Failed to get signed URL, falling back to public URL:', signedErr);
        }
      }

      // Fallback to public URL
      setProfileImageUrl((res.profile.profile_image_url as string) || null);
    } catch { }
  }, [token]);

  useEffect(() => { loadProfile(); }, [loadProfile]);
  useFocusEffect(
    useCallback(() => {
      // Refresh when returning to this screen
      loadProfile();
    }, [loadProfile])
  );

  if (showAttendance) {
    return (
      <AttendanceScreen
        onBack={() => setShowAttendance(false)}
      />
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* Header with QR Scanner Button */}
      <View style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingTop: 56,
        paddingBottom: 16
      }}>
        <Typography variant="headingLg">My Hub</Typography>
        {!isGraduated ? (
          <Pressable
            accessibilityLabel="Open QR scanner"
            onPress={() => setShowAttendance(true)}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.accent,
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: colors.shadowTint,
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 4,
              elevation: 3,
            }}
          >
            <Ionicons name="qr-code" size={24} color={colors.surface} />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 72 }}
      >
        {isGraduated ? (
          <Card className="mb-4" style={{ borderColor: colors.borderSubtle, borderWidth: 1 }}>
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
        <Card className="mb-4">
          <ProfileHeader
            title={getFullName(profile)}
            subtitle={profile?.email || undefined}
            imageUrl={profileImageUrl}
          />

          {/* Profile Information Section */}
          <View style={{ marginTop: spacing[4], gap: spacing[3] }}>
            {/* Email */}
            {profile?.email && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="mail-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Email</Typography>
                  <Typography variant="body">{profile.email}</Typography>
                </View>
              </View>
            )}

            {/* Phone */}
            {profile?.phone && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="call-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Phone</Typography>
                  <Typography variant="body">{profile.phone}</Typography>
                </View>
              </View>
            )}

            {/* Member ID, Batch & Year */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
              <Ionicons name="school-outline" size={18} color={colors.textMuted} />
              <View style={{ flex: 1 }}>
                <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Member ID & Batch</Typography>
                <Typography variant="body">
                  {formatMemberIdentity(profile?.member_id, profile?.batch_year, profile?.year_of_study, profile?.academic_year) || 'Not set — pick your batch in Edit Profile'}
                </Typography>
              </View>
            </View>

            {/* Department */}
            {profile?.department && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="library-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Department</Typography>
                  <Typography variant="body">{formatDepartment(profile.department)}</Typography>
                </View>
              </View>
            )}

            {/* Role */}
            {profile?.role && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                <Ionicons name="person-outline" size={18} color={colors.textMuted} />
                <View style={{ flex: 1 }}>
                  <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Role</Typography>
                  <Typography variant="body">{profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}</Typography>
                </View>
              </View>
            )}

            {/* Profile Completion Status */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing[2],
              marginTop: spacing[2],
              paddingTop: spacing[3],
              borderTopWidth: 1,
              borderTopColor: colors.borderSubtle
            }}>
              <Ionicons
                name={user?.profileComplete ? "checkmark-circle" : "alert-circle-outline"}
                size={18}
                color={user?.profileComplete ? colors.success || colors.accent : colors.warning || colors.textMuted}
              />
              <View style={{ flex: 1 }}>
                <Typography variant="bodySmMuted" style={{ marginBottom: 2 }}>Profile Status</Typography>
                <Typography variant="body" style={{
                  color: user?.profileComplete ? colors.success || colors.accent : colors.warning || colors.textMuted
                }}>
                  {user?.profileComplete ? 'Complete' : 'Incomplete'}
                </Typography>
              </View>
            </View>
          </View>

          <View style={{ marginTop: spacing[4], gap: spacing[2] }}>
            {!isGraduated ? (
              <Button
                title="Edit Profile"
                variant="solid"
                onPress={() => router.push('/(main)/more/settings/profile' as any)}
              />
            ) : null}
            <Button title="Logout" variant="outline" onPress={() => signOut()} />
          </View>
        </Card>
        <Card className="mb-4">
          <Typography variant="body" className="font-inter-semibold text-base mb-1">Yearly Wrap & History</Typography>
          <Typography variant="bodySmMuted" className="mb-2">Review your courses, attendance, events, family, and batch history by year.</Typography>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/yearly-wrap' as any)}>
            <Typography variant="body" className="text-primary">Open</Typography>
          </Pressable>
        </Card>
        <Card className="mb-4">
          <Typography variant="body" className="font-inter-semibold text-base mb-1">My Family</Typography>
          <Typography variant="bodySmMuted" className="mb-2">See your family and members.</Typography>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/my-family' as any)}>
            <Typography variant="body" className="text-primary">Open</Typography>
          </Pressable>
        </Card>
        <Card className="mb-4">
          <Typography variant="body" className="font-inter-semibold text-base mb-1">My Courses</Typography>
          <Typography variant="bodySmMuted" className="mb-2">Browse your enrolled courses and on-demand resources.</Typography>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/my-courses' as any)}>
            <Typography variant="body" className="text-primary">Open</Typography>
          </Pressable>
        </Card>
        {!isGraduated ? (
          <Card className="mb-4">
            <Typography variant="body" className="font-inter-semibold text-base mb-1">Register for a Course</Typography>
            <Typography variant="bodySmMuted" className="mb-2">See the courses open to your batch, or scan a registration QR.</Typography>
            <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/register-course' as any)}>
              <Typography variant="body" className="text-primary">Open</Typography>
            </Pressable>
          </Card>
        ) : null}
        {!isGraduated ? (
          <Card className="mb-4">
            <Typography variant="body" className="font-inter-semibold text-base mb-1">Course Invitations</Typography>
            <Typography variant="bodySmMuted" className="mb-2">Accept or decline course registration requests for your batch.</Typography>
            <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/course-invitations' as any)}>
              <Typography variant="body" className="text-primary">Open</Typography>
            </Pressable>
          </Card>
        ) : null}
        <Card>
          <Typography variant="body" className="font-inter-semibold text-base mb-1">Attendance Scorecard</Typography>
          <Typography variant="bodySmMuted" className="mb-2">Separate figures for your course sessions and events attended.</Typography>
          <Pressable accessibilityRole="button" onPress={() => router.push('/(main)/hub/scorecard' as any)}>
            <Typography variant="body" className="text-primary">Open</Typography>
          </Pressable>
        </Card>
      </ScrollView>
    </View>
  );
}
