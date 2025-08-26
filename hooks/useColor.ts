import { useThemeTokens } from '@/contexts/ThemeContext';

export type ColorRole = 'bg' | 'surface' | 'surfaceAlt' | 'elevated' | 'outline' | 'text' | 'textMuted' | 'accent' | 'danger' | 'primary';

interface RoleResult {
  color: string;
  className?: string; // optional tailwind alias if static
}

export function useColor(role: ColorRole): RoleResult {
  const { colors, mode } = useThemeTokens();
  switch (role) {
    case 'bg':
      return { color: colors.bg };
    case 'surface':
      return { color: mode === 'dark' ? colors.surface : '#FFFFFF' };
    case 'surfaceAlt':
      return { color: mode === 'dark' ? '#182622' : colors.surface };
    case 'elevated':
      return { color: mode === 'dark' ? '#1F302B' : '#FFFFFF' };
    case 'outline':
      return { color: mode === 'dark' ? colors.olive : colors.lemongrass };
    case 'text':
      return { color: mode === 'dark' ? colors.charcoal : colors.charcoal };
    case 'textMuted':
      return { color: mode === 'dark' ? '#A0ACA8' : '#5A5A5A' };
    case 'accent':
      return { color: colors.accent };
    case 'danger':
      return { color: colors.danger };
    case 'primary':
      return { color: colors.primary };
    default:
      return { color: colors.charcoal };
  }
}
