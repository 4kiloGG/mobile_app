import { formatRelative } from '@/utils/relative-time';

const now = new Date('2026-12-25T12:04:00+03:00');
const at = (iso: string) => formatRelative(iso, now);

const original = Intl.RelativeTimeFormat;
afterEach(() => {
  (Intl as any).RelativeTimeFormat = original;
});

describe.each([['with Intl.RelativeTimeFormat', true], ['without Intl.RelativeTimeFormat', false]])('%s', (_name, hasIntl) => {
  beforeEach(() => {
    if (!hasIntl) (Intl as any).RelativeTimeFormat = undefined;
  });

  it.each([
    ['2026-12-25T14:04:00+03:00', 'in 2 hours'],
    ['2026-12-25T10:04:00+03:00', '2 hours ago'],
    ['2026-12-25T12:14:00+03:00', 'in 10 minutes'],
    ['2026-12-20T12:04:00+03:00', '5 days ago'],
    ['2027-02-23T12:04:00+03:00', 'in 2 months'],
    ['2023-12-25T12:04:00+03:00', '3 years ago'],
    ['2029-12-25T12:04:00+03:00', 'in 3 years'],
  ])('%s reads "%s"', (iso, expected) => {
    expect(at(iso)).toBe(expected);
  });
});
