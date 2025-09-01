// Elevation & shadow design tokens
// Using dual-layer shadow (ambient + key) concept for iOS/Android parity
export interface ElevationSpec { shadowColor: string; shadowOpacity: number; shadowRadius: number; shadowOffset: { width: number; height: number }; elevation: number; }

export const elevation: Record<string, ElevationSpec> = {
  none: { shadowColor: 'transparent', shadowOpacity: 0, shadowRadius: 0, shadowOffset: { width:0, height:0 }, elevation:0 },
  xs:   { shadowColor: '#000000', shadowOpacity: 0.06, shadowRadius: 2, shadowOffset: { width:0, height:1 }, elevation:1 },
  sm:   { shadowColor: '#000000', shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width:0, height:2 }, elevation:2 },
  md:   { shadowColor: '#000000', shadowOpacity: 0.10, shadowRadius: 8, shadowOffset: { width:0, height:4 }, elevation:4 },
  lg:   { shadowColor: '#000000', shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width:0, height:6 }, elevation:6 },
  xl:   { shadowColor: '#000000', shadowOpacity: 0.16, shadowRadius: 20, shadowOffset: { width:0, height:10 }, elevation:10 },
};
