/**
 * Ethiopian-calendar year, batch, and year-of-study helpers.
 * Mirrors backend `utils/ethiopian_calendar.py` (see GLOSSARY.md: Batch, Year of Study).
 */

function isGregorianLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function ethiopianYear(day: Date = new Date()): number {
  const gYear = day.getFullYear();
  const month = day.getMonth() + 1; // 1-12
  const date = day.getDate(); // 1-31
  const newYearDay = isGregorianLeap(gYear + 1) ? 12 : 11;
  if (month > 9 || (month === 9 && date >= newYearDay)) {
    return gYear - 7;
  }
  return gYear - 8;
}

export function yearOfStudy(batchYear: number, currentEcYear: number = ethiopianYear()): number {
  return currentEcYear - batchYear + 1;
}

export function formatBatchAndYear(
  batchYear?: number | null,
  yearOfStudyVal?: number | null,
  legacyAcademicYear?: string | null
): string {
  if (typeof batchYear === 'number' && Number.isFinite(batchYear)) {
    const resolvedYear =
      typeof yearOfStudyVal === 'number' && Number.isFinite(yearOfStudyVal)
        ? yearOfStudyVal
        : yearOfStudy(batchYear);
    return `Batch ${batchYear} · Year ${resolvedYear}`;
  }
  if (legacyAcademicYear && legacyAcademicYear.trim()) {
    const trimmed = legacyAcademicYear.trim();
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }
  return '';
}

export function formatMemberIdentity(
  memberId?: string | null,
  batchYear?: number | null,
  yearOfStudyVal?: number | null,
  legacyAcademicYear?: string | null
): string {
  const parts: string[] = [];
  if (memberId && memberId.trim()) {
    parts.push(memberId.trim());
  }
  const batchAndYear = formatBatchAndYear(batchYear, yearOfStudyVal, legacyAcademicYear);
  if (batchAndYear) {
    parts.push(batchAndYear);
  }
  return parts.join(' · ');
}

export function getBatchYearOptions(
  count: number = 7,
  currentEcYear: number = ethiopianYear()
): Array<{ label: string; value: string }> {
  const options: Array<{ label: string; value: string }> = [];
  for (let i = 0; i < count; i++) {
    const batch = currentEcYear - i;
    const year = yearOfStudy(batch, currentEcYear);
    options.push({
      label: `Batch ${batch} (Year ${year})`,
      value: String(batch),
    });
  }
  return options;
}
