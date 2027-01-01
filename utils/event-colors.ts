/**
 * Colours for events and announcement cards. White text sits on both ends of each pair, so every colour
 * keeps at least 4.5:1 contrast with white (checked in tests/utils/event-colors.test.ts).
 */
export const EVENT_GRADIENTS = [
  ['#4F5BD5', '#6B3FA0'],
  ['#0B7A6F', '#0A5D47'],
  ['#B45309', '#9A3412'],
  ['#0F766E', '#1E5F8A'],
  ['#1D6FB8', '#1E4E8C'],
  ['#15803D', '#0F5F4A'],
] as const;

/** The same event always gets the same colours. */
export function eventGradient(title: string) {
  return EVENT_GRADIENTS[Math.abs((title.charCodeAt(0) || 0) + title.length) % EVENT_GRADIENTS.length];
}
