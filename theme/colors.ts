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
};

export const darkColors = {
  forest: '#03291F',
  charcoal: '#F5F5F5', // invert usage for text
  olive: '#A4A15A',
  lemongrass: '#717343',
  surface: '#111C18',
  bg: '#0B1411',
  primary: '#CDCC80', // swap emphasis
  secondary: '#939139',
  primaryContrast: '#03291F',
  accent: '#CDCC80',
  accentBlue: '#2193b0',
  accentGreen: '#11998e',
  accentYellow: '#f6d365',
  accentPurple: '#7b4397',
  danger: '#F87171',
};

export type ThemeMode = 'light' | 'dark';
export type BrandColor = keyof typeof lightColors;

export const colors = lightColors; // backwards compatibility (default light)

export function getColors(mode: ThemeMode) {
  return mode === 'dark' ? darkColors : lightColors;
}
