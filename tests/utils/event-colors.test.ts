import { EVENT_GRADIENTS, eventGradient } from '@/utils/event-colors';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test.each(EVENT_GRADIENTS.flat())('white text is readable on %s', colour => {
  expect(1.05 / (luminance(colour) + 0.05)).toBeGreaterThanOrEqual(4.5);
});

test('an event keeps its colours, even without a title', () => {
  expect(eventGradient('Retreat')).toBe(eventGradient('Retreat'));
  expect(eventGradient('')).toBeDefined();
});
