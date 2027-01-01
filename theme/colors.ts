// Light & dark brand palettes. Keep semantic aliases for easier re-theming.
export const lightColors = {
  forest: '#03291F',
  charcoal: '#333333',
  olive: '#939139',
  lemongrass: '#CDCC80',
  surface: '#F4F7FA',
  bg: '#F4F7FA',
  primary: '#03291F',
  secondary: '#939139',
  primaryContrast: '#FFFFFF',
  accent: '#CDCC80',
  accentBlue: '#4facfe',
  accentGreen: '#43e97b',
  accentYellow: '#f6d365',
  accentPurple: '#a18cd1',
  danger: '#DC2626',
  // --- semantic extensions (Phase 1) ---
  codeInlineBg: '#F1F1F1',
  codeBlockBg: '#F5F5F5',
  codeBlockBgAlt: '#F5F5F5',
  textMuted: '#555555',
  textPlaceholder: '#7b7f85',
  statusError: '#dc2626',
  statusSuccess: '#16a34a',
  successText: '#166534',
  statusInfo: '#334155',
  statusDraft: '#E3B341',
  borderSubtle: '#d7e3df',
  surfaceAlt: '#FFFFFF',
  surfaceDepth: '#F4F7FA',
  surfaceTranslucent: '#FFFFFFFA',
  brandEmphasis: '#064434',
  textSubtle: '#6b7d74',
  shadowTint: '#02241c',
  overlayAccentGradientStart: '#93913940',
  overlayAccentGradientEnd: '#CDCC8033',
  overlaySoft: 'rgba(0,0,0,0.35)',
  link: '#2e78b7',
  actionPrimaryFg: '#2563eb',
  
  // --- Enhanced interaction states ---
  primaryHover: '#064434',
  primaryPressed: '#041E17',
  primaryDisabled: '#03291F80',
  successHover: '#15803d',
  successPressed: '#166534',
  errorHover: '#b91c1c',
  errorPressed: '#991b1b',
  
  // --- Focus and validation states ---
  focusRing: '#CDCC80',
  focusRingError: '#fca5a5',
  focusRingSuccess: '#86efac',
  
  // --- Enhanced surfaces ---
  surfaceHover: '#EAEEF2',
  surfacePressed: '#E0E7ED',
  surfaceElevated: '#FFFFFF',
};

export const darkColors = {
  forest: '#03291F',
  charcoal: '#F5F5F5', // invert usage for text
  olive: '#A4A15A',
  lemongrass: '#717343',
  surface: '#111C18',
  bg: '#000',
  primary: '#CDCC80', // swap emphasis
  secondary: '#939139',
  primaryContrast: '#03291F',
  accent: '#CDCC80',
  accentBlue: '#2193b0',
  accentGreen: '#11998e',
  accentYellow: '#f6d365',
  accentPurple: '#7b4397',
  danger: '#F87171',
  // --- semantic extensions (Phase 1) ---
  codeInlineBg: '#22322D',
  codeBlockBg: '#1A2925',
  codeBlockBgAlt: '#13201C',
  textMuted: '#8DA59D',
  textPlaceholder: '#7b7f85',
  statusError: '#dc2626',
  statusSuccess: '#16a34a',
  successText: '#86EFAC',
  statusInfo: '#334155',
  statusDraft: '#E3B341',
  borderSubtle: '#273831',
  surfaceAlt: '#1A2622',
  surfaceDepth: '#111C18',
  surfaceTranslucent: 'rgba(17,28,24,0.85)',
  brandEmphasis: '#064434',
  textSubtle: '#6b7d74',
  shadowTint: '#02241c',
  overlayAccentGradientStart: '#93913940',
  overlayAccentGradientEnd: '#CDCC8033',
  overlaySoft: 'rgba(0,0,0,0.45)',
  link: '#2f95dc',
  actionPrimaryFg: '#2563eb',
  
  // --- Enhanced interaction states ---
  primaryHover: '#E0DD91',
  primaryPressed: '#D4D082',
  primaryDisabled: '#CDCC8080',
  successHover: '#22c55e',
  successPressed: '#16a34a',
  errorHover: '#ef4444',
  errorPressed: '#dc2626',
  
  // --- Focus and validation states ---
  focusRing: '#CDCC80',
  focusRingError: '#fca5a5',
  focusRingSuccess: '#86efac',
  
  // --- Enhanced surfaces ---
  surfaceHover: '#1F2B26',
  surfacePressed: '#253229',
  surfaceElevated: '#1A2622',
};

export type ThemeMode = 'light' | 'dark';
export type BrandColor = keyof typeof lightColors;

export const colors = lightColors; // backwards compatibility (default light)

export function getColors(mode: ThemeMode) {
  return mode === 'dark' ? darkColors : lightColors;
}
