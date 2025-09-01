import React from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { Typography } from '@/components/primitives/Typography';
import { useThemeTokens } from '@/contexts/ThemeContext';
import { Feather } from '@expo/vector-icons';

export type MarkdownAction =
  | 'bold'
  | 'italic'
  | 'h1'
  | 'h2'
  | 'ul'
  | 'link'
  | 'code'
  | 'codeBlock'
  | 'quote'
  | 'image'
  | 'preview';

interface ActionDef {
  key: MarkdownAction;
  label?: string; // For textual buttons (H1/H2)
  icon?: keyof typeof Feather.glyphMap;
}

interface Props {
  onAction: (action: MarkdownAction) => void;
  previewing: boolean;
  disabled?: boolean;
}

const ACTIONS: ActionDef[] = [
  { key: 'h1', label: 'H1' },
  { key: 'h2', label: 'H2' },
  { key: 'bold', icon: 'bold' },
  { key: 'italic', icon: 'italic' },
  { key: 'ul', icon: 'list' },
  { key: 'quote', icon: 'message-square' },
  { key: 'code', icon: 'code' },
  { key: 'codeBlock', icon: 'file-text' },
  { key: 'link', icon: 'link' },
  { key: 'image', icon: 'image' },
  { key: 'preview', icon: 'eye' },
];

export function MarkdownToolbar({ onAction, previewing, disabled }: Props) {
  const { colors, mode } = useThemeTokens();
  const barBg = mode === 'dark' ? colors.surfaceAlt : colors.surface;
  const inactiveBg = mode === 'dark' ? colors.codeBlockBg : colors.bg;
  const activeBg = colors.primary;
  const inactiveFg = mode === 'dark' ? colors.textMuted : colors.primary;
  const activeFg = colors.primaryContrast;
  const border = mode === 'dark' ? colors.borderSubtle : colors.lemongrass + '55';

  return (
    <View style={{ borderWidth: 1, borderColor: border, backgroundColor: barBg, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 6 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center' }}>
        {ACTIONS.map(a => {
          const active = a.key === 'preview' && previewing;
          const bg = active ? activeBg : inactiveBg;
          const fg = active ? activeFg : inactiveFg;
          return (
            <Pressable
              key={a.key}
              onPress={() => !disabled && onAction(a.key)}
              accessibilityRole="button"
              accessibilityLabel={`Markdown ${a.label || a.key}`}
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: bg,
                marginRight: 8,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: disabled ? 0.5 : 1,
              }}
            >
              {a.icon ? (
                <Feather name={a.icon} size={18} color={fg} />
              ) : (
                <Typography style={{ color: fg, fontWeight: '600', fontSize: 13 }}>{a.label}</Typography>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export default MarkdownToolbar;
