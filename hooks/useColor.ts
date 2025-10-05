import { useThemeTokens } from '@/contexts/ThemeContext';

export type ColorRole =
  | 'bg'
  | 'surface'
  | 'surfaceAlt'
  | 'elevated'
  | 'outline'
  | 'text'
  | 'textMuted'
  | 'accent'
  | 'danger'
  | 'primary';

interface RoleResult { color: string; className?: string }

export function useColor(role: ColorRole): RoleResult {
  const { colors, mode } = useThemeTokens();
  const map: Record<ColorRole, string> = {
    bg: colors.bg,
    surface: mode === 'dark' ? colors.surfaceAlt : '#FFFFFF',
    surfaceAlt: colors.surfaceAlt,
    elevated: mode === 'dark' ? colors.surfaceDepth : '#FFFFFF',
    outline: colors.borderSubtle || colors.lemongrass,
    text: colors.charcoal,
    textMuted: colors.textMuted,
    accent: colors.accent,
    danger: colors.statusError || colors.danger,
    primary: colors.primary,
  };
  return { color: map[role] };
}
