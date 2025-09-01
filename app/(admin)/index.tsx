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
  return (
    <ScrollView style={{ flex:1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingHorizontal: spacing[5], paddingTop: spacing[10], paddingBottom: spacing[10] }}>
      <Typography variant="headingLg" style={{ marginBottom: spacing[4] }}>Admin Dashboard</Typography>
      <View style={{ gap: spacing[4] }}>
        <Pressable onPress={() => router.push('/(admin)/candidate-selection')}>
          <Card>
            <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Leader Candidates</Typography>
            <Typography variant="bodySmMuted">Select mothers, fathers, apostles.</Typography>
          </Card>
        </Pressable>
        {/* Future: Shuffle Preview */}
        <Card>
          <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Shuffle Preview</Typography>
          <Typography variant="bodySmMuted">Coming soon.</Typography>
        </Card>
        {/* Future: Assign New Student */}
        <Card>
          <Typography variant="headingSm" style={{ marginBottom: spacing[1] }}>Assign New Student</Typography>
          <Typography variant="bodySmMuted">Coming soon.</Typography>
        </Card>
      </View>
    </ScrollView>
  );
}
