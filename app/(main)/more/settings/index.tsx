import React from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Button } from '@/components/primitives/Button';
import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useAuth } from '@/contexts/AuthContext';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface SettingsRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}

function SettingsNavRow({ icon, title, subtitle, onPress }: SettingsRowProps) {
  const { colors } = useThemeTokens();

  return (
    <Card padded={false} style={{ overflow: 'hidden' }}>
      <Pressable
        cssInterop={false}
        accessibilityRole="button"
        accessibilityLabel={`${title}. ${subtitle}`}
        android_ripple={{ color: colors.surfacePressed }}
        onPress={onPress}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 64,
          paddingHorizontal: 16,
          paddingVertical: 12,
          gap: 14,
          backgroundColor: pressed ? colors.surfaceHover : 'transparent',
        })}
      >
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: `${colors.primary}18`,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>

        <View style={{ flex: 1 }}>
          <Typography style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
            {title}
          </Typography>
          <Typography variant="bodySmMuted" style={{ color: colors.textMuted, marginTop: 2 }}>
            {subtitle}
          </Typography>
        </View>

        <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
      </Pressable>
    </Card>
  );
}

export default function SettingsScreen() {
  const { mode, toggleMode, colors, spacing } = useThemeTokens();
  const { signOut } = useAuth();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Settings"
        subtitle="Profile, appearance & notifications"
        icon="settings-outline"
        onBack={() => router.back()}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: spacing?.[4] ?? 16,
          gap: spacing?.[3] ?? 12,
          paddingBottom: 72,
        }}
        showsVerticalScrollIndicator={false}
      >
        <SettingsNavRow
          icon="person-circle-outline"
          title="Profile & Account"
          subtitle="Photo, personal details, Telegram & repeat requests"
          onPress={() => router.push('/(main)/more/settings/profile' as any)}
        />

        <Card padded>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              minHeight: 48,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: 14 }}>
              <View
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  backgroundColor: `${colors.primary}18`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons
                  name={mode === 'dark' ? 'moon-outline' : 'sunny-outline'}
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Typography style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                  Dark Mode
                </Typography>
                <Typography variant="bodySmMuted" style={{ color: colors.textMuted, marginTop: 2 }}>
                  Toggle appearance theme
                </Typography>
              </View>
            </View>
            <Switch
              value={mode === 'dark'}
              onValueChange={toggleMode}
              accessibilityLabel="Toggle dark mode"
            />
          </View>
        </Card>

        <SettingsNavRow
          icon="notifications-outline"
          title="Notification Preferences"
          subtitle="Manage your notification channels and categories"
          onPress={() => router.push('/(main)/more/settings/notifications' as any)}
        />

        <View style={{ marginTop: 12 }}>
          <Button
            title="Sign Out"
            variant="outline"
            fullWidth
            onPress={() => void signOut()}
          />
        </View>
      </ScrollView>
    </View>
  );
}
