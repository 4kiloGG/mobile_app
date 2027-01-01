import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Alert,
  AppState,
  AppStateStatus,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';

import { LoadError } from '@/components/composite/LoadError';
import ProfilePhotoPicker, { ProfilePhotoValue } from '@/components/forms/ProfilePhotoPicker';
import Button from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import Select from '@/components/primitives/Select';
import { ListSkeleton } from '@/components/primitives/Skeleton';
import { StatusBadge } from '@/components/primitives/StatusBadge';
import TextField from '@/components/primitives/TextField';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { departmentEnum, genderEnum, languageEnum, profileUpdateSchema } from '@/schemas/profile';
import type { Profile } from '@/schemas/profile';
import {
  getMyProfile,
  updateMyProfile,
  createTelegramLink,
  unlinkTelegram,
} from '@/services/profile';
import { formatMemberIdentity, getBatchYearOptions } from '@/utils/ethiopian-calendar';

const batchYearOptions = getBatchYearOptions();

const departmentOptions = departmentEnum.options.map(dept => ({
  label: dept.charAt(0).toUpperCase() + dept.slice(1).replace(/_/g, ' '),
  value: dept,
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [photo, setPhoto] = useState<ProfilePhotoValue | null>(null);
  const [initialUrl, setInitialUrl] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const isGraduated = authGraduated || profile?.account_verified === 'graduated';

  // Telegram state
  const [telegramLinked, setTelegramLinked] = useState(false);
  const [telegramLoading, setTelegramLoading] = useState(false);
  const awaitingTelegramLinkRef = useRef(false);

  // Form fields
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [telegramUsername, setTelegramUsername] = useState('');
  const [batchYear, setBatchYear] = useState<string | null>(null);
  const [department, setDepartment] = useState<string | null>(null);
  const [gender, setGender] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  // ── load profile ───────────────────────────────────────────────────────────

  const loadProfile = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setLoadError(null);
    try {
      const res = await getMyProfile(token);
      const p = res.profile;
      setProfile(p);
      setFirstName(p.first_name || '');
      setLastName(p.last_name || '');
      setPhone(p.phone || '');
      setTelegramUsername(p.telegram_username || '');
      setBatchYear(p.batch_year != null ? String(p.batch_year) : null);
      setDepartment(p.department || null);
      setGender(p.gender || null);
      setLanguage(p.language || null);
      setInitialUrl(p.profile_image_url || null);
      setTelegramLinked(Boolean(p.telegram_linked));
    } catch (e: any) {
      setLoadError(e?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  const refreshTelegramStatus = useCallback(async () => {
    if (!token) return;
    try {
      const res = await getMyProfile(token);
      const p = res.profile;
      setTelegramLinked(Boolean(p.telegram_linked));
      setProfile(prev =>
        prev
          ? { ...prev, telegram_linked: p.telegram_linked, telegram_username: p.telegram_username }
          : p
      );
    } catch {}
  }, [token]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  // Refetch Telegram link status only when returning from the bot link flow,
  // so unsaved edits on other fields are never wiped on normal app resume.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active' && awaitingTelegramLinkRef.current) {
        awaitingTelegramLinkRef.current = false;
        void refreshTelegramStatus();
      }
    });
    return () => sub.remove();
  }, [refreshTelegramStatus]);

  // ── save changes ───────────────────────────────────────────────────────────

  const handleSave = async () => {
    if (!token) return;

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
      Alert.alert('No Changes', "You haven't made any changes to save.");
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
      // M1: handle batch_year_too_old from the backend
      const code = e?.code || '';
      const msg: string = e?.message || '';
      if (code === 'batch_year_too_old' || msg.toLowerCase().includes('batch_year_too_old')) {
        setErrors(prev => ({
          ...prev,
          batch_year: 'That batch year is too far in the past. Please select a more recent year.',
        }));
      } else {
        Alert.alert('Update Failed', msg || 'Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  // ── Telegram linking ───────────────────────────────────────────────────────

  const handleTelegramLink = async () => {
    if (!token) return;
    setTelegramLoading(true);
    try {
      const res = await createTelegramLink(token);
      // Open the bot deep-link; refresh both on browser dismissal (iOS) and on foreground resume.
      awaitingTelegramLinkRef.current = true;
      await WebBrowser.openBrowserAsync(res.url);
      awaitingTelegramLinkRef.current = false;
      await refreshTelegramStatus();
    } catch (e: any) {
      const code = e?.code || '';
      const msg: string = e?.message || '';
      if (
        code === 'telegram_not_configured' ||
        msg.toLowerCase().includes('telegram_not_configured')
      ) {
        Alert.alert(
          'Telegram not configured',
          'The Telegram bot is not set up on this server. Contact your administrator.',
        );
      } else {
        Alert.alert('Link failed', msg || 'Could not create a Telegram link. Try again later.');
      }
    } finally {
      setTelegramLoading(false);
    }
  };

  const handleTelegramUnlink = async () => {
    if (!token) return;
    Alert.alert(
      'Unlink Telegram',
      'Are you sure you want to remove your Telegram connection?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unlink',
          style: 'destructive',
          onPress: async () => {
            setTelegramLoading(true);
            try {
              await unlinkTelegram(token);
              setTelegramLinked(false);
              setProfile(prev => prev ? { ...prev, telegram_linked: false } : prev);
            } catch (e: any) {
              Alert.alert('Unlink failed', e?.message || 'Could not unlink Telegram. Try again.');
            } finally {
              setTelegramLoading(false);
            }
          },
        },
      ],
    );
  };

  // ── render ─────────────────────────────────────────────────────────────────

  const horizontalPad = spacing?.[4] ?? 16;

  const header = (
    <ProfessionalHeader
      title="Edit Profile"
      subtitle="Photo, personal info, Telegram & batch"
      icon="person-circle-outline"
      onBack={() => router.back()}
    />
  );

  if (loading && !profile) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <ListSkeleton count={4} />
        </View>
      </View>
    );
  }

  if (loadError && !profile) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ padding: horizontalPad }}>
          <LoadError message={loadError} onRetry={() => void loadProfile()} />
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.bg }}
    >
      {header}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: horizontalPad, paddingBottom: spacing?.[6] ?? 24 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {isGraduated ? (
          <Card className="mb-4" style={{ marginHorizontal: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
              <Typography variant="headingSm">Graduated Account</Typography>
              <StatusBadge label="Read-only" tone="info" />
            </View>
            <Typography variant="bodySmMuted">
              Graduated accounts cannot edit profile details or request a repeat year.
            </Typography>
          </Card>
        ) : null}

        {/* Profile photo */}
        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Profile Photo</Typography>
          <ProfilePhotoPicker
            value={photo || (initialUrl ? ({ url: initialUrl } as ProfilePhotoValue) : null)}
            onChange={setPhoto}
          />
        </Card>

        {/* Personal information */}
        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Personal Information</Typography>
          <View style={{ gap: spacing[3] }}>
            <TextField
              variant="floating"
              label="First Name"
              value={firstName}
              onChangeText={(val) => { setFirstName(val); setErrors(prev => ({ ...prev, first_name: undefined })); }}
              placeholder="Enter your first name"
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
              error={errors.first_name}
            />
            <TextField
              variant="floating"
              label="Last Name"
              value={lastName}
              onChangeText={(val) => { setLastName(val); setErrors(prev => ({ ...prev, last_name: undefined })); }}
              placeholder="Enter your last name"
              leftIcon={<Ionicons name="person-outline" size={20} color={colors.textMuted} />}
              error={errors.last_name}
            />
            <TextField
              variant="floating"
              label="Phone Number"
              value={phone}
              onChangeText={(val) => { setPhone(val); setErrors(prev => ({ ...prev, phone: undefined })); }}
              placeholder="Enter your phone number"
              keyboardType="phone-pad"
              leftIcon={<Ionicons name="call-outline" size={20} color={colors.textMuted} />}
              error={errors.phone}
            />
            <TextField
              variant="floating"
              label="Telegram Username"
              value={telegramUsername}
              onChangeText={(val) => { setTelegramUsername(val); setErrors(prev => ({ ...prev, telegram_username: undefined })); }}
              placeholder="e.g. @username"
              autoCapitalize="none"
              leftIcon={<Ionicons name="paper-plane-outline" size={20} color={colors.textMuted} />}
              error={errors.telegram_username}
            />
          </View>
        </Card>

        {/* Telegram account linking */}
        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing?.[2] ?? 8, marginBottom: spacing?.[3] ?? 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing?.[2] ?? 8 }}>
              <Ionicons name="paper-plane-outline" size={20} color={colors.textMuted} />
              <Typography variant="body" className="font-inter-semibold text-base">Telegram</Typography>
            </View>
            <StatusBadge
              label={telegramLinked ? 'Linked' : 'Not linked'}
              tone={telegramLinked ? 'success' : 'neutral'}
            />
          </View>
          {telegramLinked ? (
            <View style={{ gap: spacing[2] }}>
              <Typography variant="bodySm" style={{ color: colors.statusSuccess }}>
                ✓ Telegram account linked
                {telegramUsername ? ` as @${telegramUsername.replace(/^@/, '')}` : ''}
              </Typography>
              <Button
                title={telegramLoading ? 'Unlinking…' : 'Unlink Telegram'}
                variant="outline"
                disabled={telegramLoading}
                onPress={handleTelegramUnlink}
              />
            </View>
          ) : (
            <View style={{ gap: spacing[2] }}>
              <Typography variant="bodySmMuted">
                Link your Telegram account to receive notifications from the bot.
              </Typography>
              <Button
                title={telegramLoading ? 'Opening…' : 'Link Telegram'}
                variant="outline"
                disabled={telegramLoading}
                onPress={handleTelegramLink}
              />
            </View>
          )}
        </Card>

        {/* Academic information */}
        <Card className="mb-4" style={{ marginHorizontal: 20 }}>
          <Typography variant="body" className="font-inter-semibold text-base mb-3">Academic Information</Typography>
          <View style={{ gap: spacing[3] }}>
            <View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2], marginBottom: spacing[2] }}>
                <Ionicons name="school-outline" size={20} color={colors.textMuted} />
                <Typography variant="bodySm" style={{ color: colors.textMuted }}>Member ID &amp; Batch</Typography>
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
                  onChange={(val) => { setBatchYear(val); setErrors(prev => ({ ...prev, batch_year: undefined })); }}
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
                onChange={(val) => { setDepartment(val); setErrors(prev => ({ ...prev, department: undefined })); }}
                error={errors.department}
                placeholder="Select your department"
              />
            </View>
          </View>
        </Card>

        {/* Preferences */}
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
                onChange={(val) => { setGender(val); setErrors(prev => ({ ...prev, gender: undefined })); }}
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
                onChange={(val) => { setLanguage(val); setErrors(prev => ({ ...prev, language: undefined })); }}
                error={errors.language}
                placeholder="Select your preferred language"
              />
            </View>
          </View>
        </Card>

        {!isGraduated ? (
          <View style={{ marginHorizontal: 20, marginTop: spacing?.[2] ?? 8 }}>
            <Button
              title={saving ? 'Saving…' : 'Save Changes'}
              disabled={saving}
              onPress={handleSave}
              variant="solid"
            />
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
