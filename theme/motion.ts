// Motion tokens: durations, easings, spring configs
export const durations = {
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
};

export const springs = {
  soft: { mass: 1, damping: 18, stiffness: 170 },
  medium: { mass: 1, damping: 20, stiffness: 210 },
  firm: { mass: 1, damping: 22, stiffness: 260 },
};
