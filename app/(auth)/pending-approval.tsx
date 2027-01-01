import React from 'react';
import { Alert, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/primitives/Button';
import { Typography } from '../../components/primitives/Typography';
import { useAuth } from '../../contexts/AuthContext';
import { useThemeTokens } from '../../contexts/ThemeContext';

export default function PendingApprovalScreen() {
  const { user, signOut } = useAuth();
  const { colors, spacing } = useThemeTokens();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const status = user?.accountStatus ?? 'pending';

  const copy: {
    icon: keyof typeof Ionicons.glyphMap;
    tone: string;
    title: string;
    body: string;
    subtext: string;
  } =
    status === 'rejected'
      ? {
          icon: 'close-circle-outline',
          tone: colors.statusError,
          title: 'Account Rejected',
          body: 'Your account registration was rejected. Please contact support.',
          subtext: 'If you believe this is a mistake, reach out to an administrator.',
        }
      : status === 'disabled'
        ? {
            icon: 'ban-outline',
            tone: colors.statusError,
            title: 'Account Blocked',
            body: 'Your account has been disabled. Please contact an administrator.',
            subtext: 'You will not be able to access the app until your account is re-enabled.',
          }
        : status === 'inactive'
          ? {
              icon: 'time-outline',
              tone: colors.statusDraft,
              title: 'Account Not Active',
              body: 'Your account is pending approval or has been restricted by an administrator. Please wait for approval or contact support.',
              subtext: 'Once your account is active, you can sign in again to continue.',
            }
          : {
              icon: 'time-outline',
              tone: colors.statusDraft,
              title: 'Account Pending Approval',
              body: 'Your account registration was successful! Please wait patiently while our administrators review and approve your account.',
              subtext: 'You will be able to access the app once your account is approved. This usually takes 1-2 business days.',
            };

  const handleBackToLogin = async () => {
    try {
      await signOut();
    } catch {
      router.replace('/(auth)/login');
    }
  };

  const handleRetryLogin = () => {
    Alert.alert(
      'Check Account Status',
      'Please enter your credentials again to check if your account is active.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Go to Login', onPress: () => void handleBackToLogin() },
      ],
    );
  };

  const horizontalPad = spacing?.[6] ?? 24;

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        paddingHorizontal: horizontalPad,
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 24,
      }}
    >
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            width: 80,
            height: 80,
            borderRadius: 40,
            backgroundColor: `${copy.tone}20`,
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 24,
          }}
        >
          <Ionicons name={copy.icon} size={40} color={copy.tone} />
        </View>

        <Typography
          variant="headingLg"
          accessibilityRole="header"
          style={{ textAlign: 'center', marginBottom: 16, color: colors.charcoal }}
        >
          {copy.title}
        </Typography>

        <Typography
          variant="body"
          style={{ textAlign: 'center', color: colors.textMuted, marginBottom: 16, lineHeight: 24 }}
        >
          {copy.body}
        </Typography>

        <Typography
          variant="bodySmMuted"
          style={{ textAlign: 'center', color: colors.textSubtle, marginBottom: 24, lineHeight: 20 }}
        >
          {copy.subtext}
        </Typography>
      </View>

      <View style={{ gap: 12 }}>
        <Button
          title="Check Approval Status"
          variant="outline"
          fullWidth
          onPress={handleRetryLogin}
        />
        <Button
          title="Back to Login"
          variant="solid"
          fullWidth
          onPress={() => void handleBackToLogin()}
        />
      </View>
    </View>
  );
}
