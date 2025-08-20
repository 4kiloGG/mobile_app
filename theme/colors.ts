// Centralized color tokens for JS/TS usage (matching tailwind.config.js)
export const colors = {
  // base brand palette
  forest: '#03291F',     // new primary (deep forest green)
  charcoal: '#333333',   // neutral dark for text
  olive: '#939139',      // supporting accent / secondary hue
  lemongrass: '#CDCC80', // light accent / subtle backgrounds
  surface: '#F4F7FA',    // default light app surface
  // semantic aliases (use these in code for easier future re-theming)
  bg: '#F4F7FA',
  primary: '#03291F',           // forest as primary
  secondary: '#939139',         // olive as secondary
  primaryContrast: '#FFFFFF',
  accent: '#CDCC80',
  danger: '#DC2626',
};

export type BrandColor = keyof typeof colors;
