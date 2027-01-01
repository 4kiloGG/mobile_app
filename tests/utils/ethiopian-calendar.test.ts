import {
  ethiopianYear,
  yearOfStudy,
  formatBatchAndYear,
  formatMemberIdentity,
  getBatchYearOptions,
} from '@/utils/ethiopian-calendar';

describe('ethiopian-calendar utils', () => {
  it('computes ethiopianYear across non-leap Meskerem 1 (Sep 11)', () => {
    expect(ethiopianYear(new Date(2026, 8, 10))).toBe(2018);
    expect(ethiopianYear(new Date(2026, 8, 11))).toBe(2019);
  });

  it('computes ethiopianYear across leap-preceding Meskerem 1 (Sep 12)', () => {
    // 2028 is a Gregorian leap year, so Meskerem 1 in 2027 is Sep 12
    expect(ethiopianYear(new Date(2027, 8, 11))).toBe(2019);
    expect(ethiopianYear(new Date(2027, 8, 12))).toBe(2020);
  });

  it('computes yearOfStudy', () => {
    expect(yearOfStudy(2016, 2019)).toBe(4);
    expect(yearOfStudy(2019, 2019)).toBe(1);
  });

  it('formats batch and year with legacy fallback', () => {
    expect(formatBatchAndYear(2016, 4, 'senior')).toBe('Batch 2016 · Year 4');
    expect(formatBatchAndYear(null, null, 'senior')).toBe('Senior');
    expect(formatBatchAndYear(null, null, null)).toBe('');
  });

  it('formats member identity with member_id, batch, and year', () => {
    expect(formatMemberIdentity('GG-2016-0042', 2017, 4, 'senior')).toBe('GG-2016-0042 · Batch 2017 · Year 4');
    expect(formatMemberIdentity('GG-2016-0042', null, null, null)).toBe('GG-2016-0042');
    expect(formatMemberIdentity(null, 2017, 3, null)).toBe('Batch 2017 · Year 3');
    expect(formatMemberIdentity(null, null, null, null)).toBe('');
  });

  it('builds descending batch year options', () => {
    const opts = getBatchYearOptions(3, 2019);
    expect(opts).toEqual([
      { label: 'Batch 2019 (Year 1)', value: '2019' },
      { label: 'Batch 2018 (Year 2)', value: '2018' },
      { label: 'Batch 2017 (Year 3)', value: '2017' },
    ]);
  });
});
