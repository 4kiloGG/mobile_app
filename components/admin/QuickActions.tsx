import React from 'react';
import { View, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useRouter } from 'expo-router';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

type Action = { label: string; href: string; icon: keyof typeof Ionicons.glyphMap };

const actions: Action[] = [
  { label: 'Create Announcement', href: '/(main)/announcements/create', icon: 'megaphone' },
  { label: 'Create Event', href: '/(main)/events/create', icon: 'calendar' },
];

const ActionButton: React.FC<Action> = ({ label, href, icon }) => {
  const router = useRouter();
  const { colors, mode } = useThemeTokens();
  // Soft backgrounds for light theme; stronger in dark for contrast
  const buttonBg = mode === 'dark' ? colors.surfaceDepth : colors.surface;
  const borderColor = colors.borderSubtle;

  return (
    <Pressable
      cssInterop={false}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push(href as any)}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 10,
        paddingHorizontal: 14,
        backgroundColor: buttonBg,
        borderRadius: 9999,
        borderWidth: 1,
        borderColor,
        shadowColor: '#000',
        shadowOpacity: mode === 'dark' ? 0.35 : 0.1,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 3 },
        elevation: 2,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <LinearGradient
        colors={[colors.primary, colors.brandEmphasis || colors.primary]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          width: 28,
          height: 28,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={16} color={'#ffffff'} />
      </LinearGradient>
  <Typography>{label}</Typography>
    </Pressable>
  );
};

const QuickActions: React.FC = () => {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {actions.map((a) => (
        <ActionButton key={a.label} {...a} />
      ))}
    </View>
  );
};

export default QuickActions;
