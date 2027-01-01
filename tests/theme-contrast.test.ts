import fs from 'fs';
import path from 'path';

import { getColors } from '@/theme/colors';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test.each(['light', 'dark'] as const)('text colours are readable on a card in %s mode', mode => {
  const colors = getColors(mode);
  for (const text of [colors.charcoal, colors.textMuted, colors.primary, colors.successText]) {
    expect(contrast(text, colors.surface)).toBeGreaterThanOrEqual(4.5);
  }
});

// The accent colours are pale: fine behind text, unreadable as text or icons in light mode.
test('no text or icon uses an accent colour', () => {
  const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith('.tsx') ? [path.join(dir, e.name)] : []);
  const pale = ['app', 'components'].flatMap(files).filter(file =>
    /\bcolor(?::\s*|=\{)colors\.accent|colorKey: 'accent/.test(fs.readFileSync(file, 'utf8')));
  expect(pale).toEqual([]);
});
