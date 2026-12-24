import React, { useEffect, useState } from 'react';
import { View, Alert, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import Button from '@/components/primitives/Button';
import { useAuth } from '@/contexts/AuthContext';
import ProfilePhotoPicker, { ProfilePhotoValue } from '@/components/forms/ProfilePhotoPicker';
import { getMyProfile, updateMyProfile } from '@/services/profile';
import TextField from '@/components/primitives/TextField';
import Select from '@/components/primitives/Select';
import { departmentEnum, genderEnum, languageEnum, profileUpdateSchema } from '@/schemas/profile';
import type { Profile } from '@/schemas/profile';
import { formatMemberIdentity, getBatchYearOptions } from '@/utils/ethiopian-calendar';

const batchYearOptions = getBatchYearOptions();

const departmentOptions = departmentEnum.options.map(dept => ({
  label: dept.charAt(0).toUpperCase() + dept.slice(1).replace(/_/g, ' '),
  value: dept
}));

const genderOptions = genderEnum.options.map(option => ({
  label: option === 'other' ? 'Other' : option.charAt(0).toUpperCase() + option.slice(1),
  value: option,
}));

const languageOptions = languageEnum.options.map(option => ({
  label: option.charAt(0).toUpperCase() + option.slice(1),
  value: option,
}));

export default function EditProfileScreen() {
  const { colors, spacing } = useThemeTokens();
  const { token, isGraduated: authGraduated } = useAuth();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<ProfilePhotoValue | null>(null);
  const [initialUrl, setInitialUrl] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const isGraduated = authGraduated || profile?.account_verified === 'graduated';

  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [batchYear, setBatchYear] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [gender, setGender] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (!token) return;
        setLoading(true);
        const res = await getMyProfile(token);
        if (!mounted) return;
        const profileData = res.profile;
        setProfile(profileData);
        setFirstName(profileData.first_name || '');
        setLastName(profileData.last_name || '');
        setPhone(profileData.phone || '');
        setTelegramUsername(profileData.telegram_username || '');
        setBatchYear(profileData.batch_year != null ? String(profileData.batch_year) : null);
        setDepartment(profileData.department || null);
        setGender(profileData.gender || null);
        setLanguage(profileData.language || null);
        const url = profileData.profile_image_url || null;
        setInitialUrl(url);
      } catch { }
      finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  const handleSave = async () => {
    if (!token) return;

    // Build update payload
    const updates: any = {};
    if (photo?.path) updates.profile_image_path = photo.path;
    if (firstName.trim() !== (profile?.first_name || '')) updates.first_name = firstName.trim() || undefined;
    if (lastName.trim() !== (profile?.last_name || '')) updates.last_name = lastName.trim() || undefined;
    if (phone.trim() !== (profile?.phone || '')) updates.phone = phone.trim() || undefined;
    if (telegramUsername.trim() !== (profile?.telegram_username || '')) {
      updates.telegram_username = telegramUsername.trim();
    }
    if (profile?.batch_year == null && batchYear) {
      updates.batch_year = Number(batchYear);
    }
    if (department !== profile?.department) updates.department = department || undefined;
    if (gender !== profile?.gender) updates.gender = gender || undefined;
    if (language !== profile?.language) updates.language = language || undefined;

    // Validate
    const parsed = profileUpdateSchema.safeParse(updates);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      parsed.error.issues.forEach(issue => {
        const field = issue.path[0];
        if (typeof field === 'string' && !fieldErrors[field]) {
          fieldErrors[field] = issue.message;
        }
      });
      setErrors(fieldErrors);
      return;
    }

    if (Object.keys(updates).length === 0) {
      Alert.alert('No Changes', 'You haven\'t made any changes to save.');
      return;
    }

    try {
      setSaving(true);
      setErrors({});
      const updated = await updateMyProfile(token, parsed.data);
      if (updated?.profile) {
        setProfile(updated.profile);
        setBatchYear(updated.profile.batch_year != null ? String(updated.profile.batch_year) : null);
      }
      Alert.alert('Profile Updated', 'Your profile has been updated successfully.');
    } catch (e: any) {
      Alert.alert('Update Failed', e?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56, justifyContent: 'center', alignItems: 'center' }}>
        <Typography variant="bodyMuted">Loading profile...</Typography>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: 56 }}>
      <View style={{ paddingHorizontal: 20, marginBottom: 16 }}>
        <Typography variant="headingLg">Edit Profile</Typography>
      </View>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: spacing[6] }}
      >
        {isGraduated ? (
          <Card className="mb-4" style={{ marginHorizontal: 20 }}>
            <Typography variant="headingSm" style={{ marginBottom: 4 }}>Graduated · Read-Only</Typography>
            <Typography variant="bodySmMuted">
              Graduated accounts cannot edit profile details or request a repeat year.
            </Typography>
          </Card>
        ) : null}
        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Profile Photo</Typography>
          <ProfilePhotoPicker
            value={photo || (initialUrl ? ({ url: initialUrl } as ProfilePhotoValue) : null)}
            onChange={setPhoto}
          />
        </Card>

        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Personal Information</Typography>

          <View style={{ gap: spacing[3] }}>
            <TextField
              variant="floating"
              label="First Name"
              value={firstName}
              onChangeText={(val) => {
                setFirstName(val);
                setErrors(prev => ({ ...prev, first_name: undefined }));
              }}
              placeholder="Enter your first name"
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
              error={errors.first_name}
            />

            <TextField
              variant="floating"
              label="Last Name"
              value={lastName}
              onChangeText={(val) => {
                setLastName(val);
                setErrors(prev => ({ ...prev, last_name: undefined }));
              }}
              placeholder="Enter your last name"
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
              error={errors.last_name}
            />

            <TextField
              variant="floating"
              label="Phone Number"
              value={phone}
              onChangeText={(val) => {
                setPhone(val);
                setErrors(prev => ({ ...prev, phone: undefined }));
              }}
              placeholder="Enter your phone number"
              keyboardType="phone-pad"
              leftIcon={<Ionicons name="call-outline" size={20} color={colors.textMuted} />}
              error={errors.phone}
            />

            <TextField
              variant="floating"
              label="Telegram Username"
              value={telegramUsername}
              onChangeText={(val) => {
                setTelegramUsername(val);
                setErrors(prev => ({ ...prev, telegram_username: undefined }));
              }}
              placeholder="e.g. @username"
              autoCapitalize="none"
              leftIcon={<Ionicons name="paper-plane-outline" size={20} color={colors.textMuted} />}
              error={errors.telegram_username}
            />
          </View>
        </Card>

        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Academic Information</Typography>

          <View style={{ gap: spacing[3] }}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
                <Ionicons name="school-outline" size={20} color={colors.textMuted} />
                <Typography variant="bodySm" style={{ color: colors.textMuted }}>Member ID & Batch</Typography>
              </View>
              {profile?.batch_year != null ? (
                <View style={{ gap: 6 }}>
                  <Typography variant="body">
                    {formatMemberIdentity(profile.member_id, profile.batch_year, profile.year_of_study, profile.academic_year)}
                  </Typography>
                  <Typography variant="bodySmMuted">
                    Batch can only be changed by an admin or through a repeat request.
                  </Typography>
                  {!isGraduated ? (
                    <View style={{ alignSelf: 'flex-start', marginTop: 4 }}>
                      <Button
                        title="Request Repeat Year"
                        variant="outline"
                        onPress={() => router.push('/(main)/more/settings/repeat-request' as any)}
                      />
                    </View>
                  ) : null}
                </View>
              ) : (
                <Select
                  value={batchYear}
                  options={batchYearOptions}
                  onChange={(val) => {
                    setBatchYear(val);
                    setErrors(prev => ({ ...prev, batch_year: undefined }));
                  }}
                  error={errors.batch_year}
                  placeholder="Select your batch (E.C. year joined)"
                />
              )}
            </View>

            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
                <Ionicons name="library-outline" size={20} color={colors.textMuted} />
                <Typography variant="bodySm" style={{ color: colors.textMuted }}>Department</Typography>
              </View>
              <Select
                value={department}
                options={departmentOptions}
                onChange={(val) => {
                  setDepartment(val);
                  setErrors(prev => ({ ...prev, department: undefined }));
                }}
                error={errors.department}
                placeholder="Select your department"
              />
            </View>
          </View>
        </Card>

        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Preferences</Typography>

          <View style={{ gap: spacing[3] }}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
                <Ionicons name="person-outline" size={20} color={colors.textMuted} />
                <Typography variant="bodySm" style={{ color: colors.textMuted }}>Gender</Typography>
              </View>
              <Select
                value={gender}
                options={genderOptions}
                onChange={(val) => {
                  setGender(val);
                  setErrors(prev => ({ ...prev, gender: undefined }));
                }}
                error={errors.gender}
                placeholder="Select your gender"
              />
            </View>

            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
                <Ionicons name="language-outline" size={20} color={colors.textMuted} />
                <Typography variant="bodySm" style={{ color: colors.textMuted }}>Language</Typography>
              </View>
              <Select
                value={language}
                options={languageOptions}
                onChange={(val) => {
                  setLanguage(val);
                  setErrors(prev => ({ ...prev, language: undefined }));
                }}
                error={errors.language}
                placeholder="Select your preferred language"
              />
            </View>
          </View>
        </Card>

        {!isGraduated ? (
          <View style={{ marginHorizontal: 20, marginTop: spacing[2] }}>
            <Button
              title={saving ? 'Saving…' : 'Save Changes'}
              disabled={saving}
              onPress={handleSave}
              variant="solid"
            />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}
