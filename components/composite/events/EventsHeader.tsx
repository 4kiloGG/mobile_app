import React from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { SearchBar } from '@/components/primitives/SearchBar';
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
  searchQuery?: string;
  onSearchChange?: (text: string) => void;
}

export default function EventsHeader({
  when,
  onChange,
  searchQuery,
  onSearchChange,
}: EventsHeaderProps) {
  const { colors } = useThemeTokens();

  return (
    <View style={{ marginBottom: 8 }}>
      <LinearGradient
        colors={[colors.forest, colors.brandEmphasis, '#0A5D47']}
        style={{
          paddingHorizontal: 20,
          paddingVertical: 20,
          marginBottom: 16,
        }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: 'rgba(255,255,255,0.2)',
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: 14,
            }}
          >
            <Ionicons name="calendar" size={22} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Typography
              variant="headingLg"
              accessibilityRole="header"
              style={{ color: '#FFFFFF', fontFamily: 'Inter_700Bold', fontSize: 24 }}
            >
              Events
            </Typography>
            <Typography
              variant="bodyXs"
              style={{ color: 'rgba(255,255,255,0.85)', fontFamily: 'Inter_500Medium', marginTop: 2 }}
            >
              {when === 'upcoming' ? 'Discover upcoming activities' : 'Events that already took place'}
            </Typography>
          </View>
        </View>
      </LinearGradient>

      {/* Upcoming / Past tabs */}
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginBottom: 12 }}
      >
        {TABS.map(tab => {
          const selected = when === tab.key;
          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityLabel={`${tab.label} events`}
              accessibilityState={{ selected }}
              onPress={() => onChange(tab.key)}
              style={{
                flex: 1,
                minHeight: 44,
                justifyContent: 'center',
                borderRadius: 14,
                alignItems: 'center',
                backgroundColor: selected ? colors.primary : colors.surfaceElevated,
                borderWidth: 1,
                borderColor: selected ? colors.primary : colors.borderSubtle,
              }}
            >
              <Typography
                style={{
                  color: selected ? colors.primaryContrast : colors.charcoal,
                  fontFamily: 'Inter_600SemiBold',
                }}
              >
                {tab.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>

      {onSearchChange !== undefined ? (
        <View style={{ paddingHorizontal: 20, marginBottom: 8 }}>
          <SearchBar
            value={searchQuery ?? ''}
            onChangeText={onSearchChange}
            placeholder="Search events by title or location…"
            accessibilityLabel="Search events"
          />
        </View>
      ) : null}
    </View>
  );
}
