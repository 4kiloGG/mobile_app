import React from 'react';
import { View, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { RunAttendance } from '@/schemas/attendance';

interface AttendanceProgressCardProps {
  /** Course runs with at least one week held. */
  runs: RunAttendance[];
  animationValue: Animated.Value;
}

export default function AttendanceProgressCard({ runs, animationValue }: AttendanceProgressCardProps) {
  const { colors } = useThemeTokens();

  return (
    <Animated.View style={{ paddingHorizontal: 20, marginBottom: 24, opacity: animationValue }}>
      <LinearGradient
        colors={[colors.accentBlue, colors.accentPurple]}
        style={{ borderRadius: 20, padding: 20 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Typography
          variant="headingSm"
          style={{ color: 'white', fontFamily: 'Inter_700Bold', fontSize: 18 }}
        >
          Your Attendance
        </Typography>
        {runs.map(run => (
          <View key={run.run_id} style={{ marginTop: 16 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Typography variant="bodySm" style={{ color: 'white', flex: 1, marginRight: 12 }} numberOfLines={1}>
                {run.course_title || 'Course'}
              </Typography>
              <Typography variant="bodySm" style={{ color: 'white' }}>
                {run.present_count} of {run.week_count} weeks
              </Typography>
            </View>
            <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 12, height: 8, overflow: 'hidden' }}>
              <View
                style={{
                  backgroundColor: 'white',
                  height: '100%',
                  width: `${(run.present_count / run.week_count) * 100}%`,
                }}
              />
            </View>
          </View>
        ))}
      </LinearGradient>
    </Animated.View>
  );
}
