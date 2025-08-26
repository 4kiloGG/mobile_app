import React from 'react';
import { Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import clsx from 'clsx';
import { LinearGradient } from 'expo-linear-gradient';
import { gradients } from '@/theme/gradients';

interface Props {
  title: string;
  starts_at: string;
  onPress?: () => void;
  accent?: 'blue' | 'green' | 'yellow' | 'purple';
}

export const EventPill: React.FC<Props> = ({ title, starts_at, onPress, accent = 'yellow' }) => {
  const time = new Date(starts_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const map = { blue: 'cardBlue', green: 'cardGreen', yellow: 'cardYellow', purple: 'cardPurple' } as const;
  const gradientKey = map[accent];
  const colors = gradients[gradientKey as keyof typeof gradients] as unknown as readonly [string, string, ...string[]];
  return (
    <Pressable accessibilityRole="button" onPress={onPress} className={clsx('mr-3 min-w-[140px]')}>
      <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingHorizontal:16, paddingVertical:12, borderRadius: 999 }}>
        <Typography variant="bodySm" className="text-white font-inter-semibold mb-1" numberOfLines={1}>{title}</Typography>
        <Typography variant="bodyXs" className="text-white/80">{time}</Typography>
      </LinearGradient>
    </Pressable>
  );
};

export default EventPill;
