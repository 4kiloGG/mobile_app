import { blogGradients, forumGradients } from '@/utils/gradients';

function contrastWithWhite(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
}

it.each([...blogGradients, ...forumGradients].flat())('white text is readable on %s', color => {
  expect(contrastWithWhite(color)).toBeGreaterThanOrEqual(4.5);
});
