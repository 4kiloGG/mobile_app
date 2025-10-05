// Shadow / elevation tokens (platform abstracted)
export const shadows = {
  none: { elevation: 0, shadowOpacity: 0 },
  sm: { elevation: 1, shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  md: { elevation: 3, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  lg: { elevation: 6, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
};
export type ShadowKey = keyof typeof shadows;
