import React, { useState } from 'react';
import { ScrollView, Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Typography } from '@/components/primitives/Typography';
import Card from '@/components/primitives/Card';
import { useAuth } from '@/contexts/AuthContext';
import Button from '@/components/primitives/Button';
import { useRouter } from 'expo-router';
import AttendanceScreen from '@/components/AttendanceScreen';

export default function HubScreen() {
  const { user, signOut } = useAuth();
  const { colors } = useThemeTokens();
  const router = useRouter();
  const [showAttendance, setShowAttendance] = useState(false);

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
        <Pressable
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
      </View>

      <ScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 72 }}
      >      
      <Card className="mb-4">
        <Typography variant="body" className="font-inter-semibold text-base mb-1">Profile</Typography>
        <Typography variant="bodySmMuted" className="mb-2">User ID: {user?.id}</Typography>
        <Typography variant="bodySmMuted" className="mb-4">Profile complete: {user?.profileComplete ? 'Yes' : 'No'}</Typography>
        <Button title="Logout" variant="outline" onPress={() => signOut()} />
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
      <Card>
        <Typography variant="body" className="font-inter-semibold text-base mb-2">Coming Soon</Typography>
        <Typography variant="bodySmMuted">Grades, family points, attendance metrics and more.</Typography>
      </Card>
      </ScrollView>
    </View>
  );
}
