// Motion tokens: durations, easings, spring configs
// Enhanced for professional-but-catchy interactions
export const durations = {
  instant: 100,
  xs: 120,
  sm: 180,
  md: 240,
  lg: 360,
  xl: 480,
};

export const easings = {
  standard: [0.4, 0, 0.2, 1],
  entrance: [0.34, 0.1, 0.2, 1],
  exit: [0.4, 0, 0.2, 1],
  emphasized: [0.2, 0, 0, 1],
  // New catchy easings
  bounce: [0.175, 0.885, 0.32, 1.275],
  gentle: [0.25, 0.46, 0.45, 0.94],
  sharp: [0.4, 0, 0.6, 1],
};

export const springs = {
  soft: { mass: 1, damping: 18, stiffness: 170 },
  medium: { mass: 1, damping: 20, stiffness: 210 },
  firm: { mass: 1, damping: 22, stiffness: 260 },
  // New playful springs
  bouncy: { mass: 0.8, damping: 12, stiffness: 200 },
  snappy: { mass: 0.6, damping: 20, stiffness: 300 },
};

// Semantic timing for consistent UX
export const timing = {
  buttonPress: durations.sm,
  inputFocus: durations.md,
  formValidation: durations.sm,
  pageTransition: durations.lg,
  loadingSpinner: durations.xl,
};
