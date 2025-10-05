// Consolidated design tokens entrypoint (Phase 1 target)
export { getColors, lightColors, darkColors, type ThemeMode } from './colors';
export * as gradients from './gradients';
export * as spacing from './spacing';
export * as radii from './radius';
export * as shadows from './shadows';
export * from './typography';
export * as motion from './motion';
export * from './elevation';

export const zIndex = {
  background: 0,
  radiance: 1,
  surface: 10,
  overlay: 50,
  toast: 100,
  modal: 200,
};

export const opacity = {
  disabled: 0.4,
  faint: 0.08,
  hover: 0.88, // future web convergence
};

// Placeholder radiance semantic seeds (will refine in Phase 4)
export const radianceSeeds = {
  light: {
    sunCore: '#FF6803',
    sunHalo: '#8C45FF',
    sunRay: '#30FFAC',
  },
  dark: {
    sunCore: '#FF6803',
    sunHalo: '#8C45FF',
    sunRay: '#30FFAC',
  }
};
