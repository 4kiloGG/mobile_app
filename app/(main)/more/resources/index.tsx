import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import Card from '@/components/primitives/Card';
import { ProfessionalHeader } from '@/components/primitives/ProfessionalHeader';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';

interface ResourceCategory {
  key: string;
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
}

const CATEGORIES: ResourceCategory[] = [
  {
    key: 'academic',
    title: 'Academic Files',
    subtitle: 'Books, exam papers, and study materials',
    icon: 'school-outline',
    route: '/(main)/more/resources/academic',
  },
  {
    key: 'spiritual',
    title: 'Religious Files',
    subtitle: 'Spiritual books and fellowship documents',
    icon: 'book-outline',
    route: '/(main)/more/resources/spiritual',
  },
  {
    key: 'songs',
    title: 'Orthodox Chants',
    subtitle: 'YouTube and audio links with lyrics',
    icon: 'musical-notes-outline',
    route: '/(main)/more/resources/songs',
  },
];

export default function ResourcesScreen() {
  const { colors, spacing } = useThemeTokens();
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ProfessionalHeader
        title="Resource Library"
        subtitle="Academic files, spiritual readings & chants"
        icon="library-outline"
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
        {CATEGORIES.map(category => (
          <Card key={category.key} padded={false} style={{ overflow: 'hidden' }}>
            <Pressable
              cssInterop={false}
              accessibilityRole="button"
              accessibilityLabel={`${category.title}. ${category.subtitle}`}
              android_ripple={{ color: colors.surfacePressed }}
              onPress={() => router.push({ pathname: category.route } as any)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                alignItems: 'center',
                minHeight: 72,
                paddingHorizontal: 16,
                paddingVertical: 14,
                gap: 14,
                backgroundColor: pressed ? colors.surfaceHover : 'transparent',
              })}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: `${colors.primary}18`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name={category.icon} size={22} color={colors.primary} />
              </View>

              <View style={{ flex: 1 }}>
                <Typography style={{ color: colors.charcoal, fontFamily: 'Inter_600SemiBold' }}>
                  {category.title}
                </Typography>
                <Typography variant="bodySmMuted" style={{ color: colors.textMuted, marginTop: 2 }}>
                  {category.subtitle}
                </Typography>
              </View>

              <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
            </Pressable>
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}
