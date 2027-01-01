import { formatPassMark, formatScore, scorePercent } from '@/utils/quiz-score';

it('writes scores and pass marks as percentages', () => {
  expect(formatScore(3, 5)).toBe('3 of 5 (60%)');
  expect(formatScore(0, 0)).toBe('0 of 0');
  expect(formatPassMark(60, 5)).toBe('Pass mark: 60% (3 of 5 points)');
  expect(formatPassMark(60, 1)).toBe('Pass mark: 60% (1 of 1 points)');
  expect(formatPassMark(50, 0)).toBe('Pass mark: 50%');
  expect(formatPassMark(0, 5)).toBe('No pass mark');
});

it('never rounds a failing score up to the pass mark', () => {
  expect(scorePercent(2, 3)).toBe(66); // 66.7% does not pass a 67% mark
});
