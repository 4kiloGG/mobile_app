import React from 'react';
import { Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import type { EventWhen } from '@/schemas/events';

const TABS: { key: EventWhen; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
];

interface EventsHeaderProps {
  when: EventWhen;
  onChange: (when: EventWhen) => void;
}

export default function EventsHeader({ when, onChange }: EventsHeaderProps) {
  const { colors } = useThemeTokens();

  return (
    <>
      <LinearGradient
        colors={[colors.primary + '20', colors.primary + '05']}
        style={{
          paddingHorizontal: 20,
          paddingVertical: 24,
          marginBottom: 16,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          <View style={{
            width: 48,
            height: 48,
            borderRadius: 24,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            marginRight: 16,
          }}>
            <Typography style={{ fontSize: 20 }}>📅</Typography>
          </View>
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingLg"
              style={{ color: colors.charcoal, fontFamily: 'Inter_700Bold', fontSize: 28 }}
            >
              Events
            </Typography>
            <Typography
              variant="bodyXs"
              style={{ color: colors.textMuted, fontFamily: 'Inter_500Medium', marginTop: 2 }}
            >
              {when === 'upcoming' ? 'Discover upcoming activities' : 'Events that already took place'}
            </Typography>
          </View>
        </View>
      </LinearGradient>

      {/* Upcoming / Past tabs: each keeps its own pages */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 16 }}>
        {TABS.map(tab => {
          const selected = when === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="button"
              accessibilityLabel={`${tab.label} events`}
              accessibilityState={{ selected }}
              onPress={() => onChange(tab.key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 16,
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : colors.surfaceElevated,
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.borderSubtle,
              }}
            >
              <Typography
                style={{
                  color: selected ? colors.surface : colors.charcoal,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {tab.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}
