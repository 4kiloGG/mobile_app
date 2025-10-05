// Lightweight relative time formatting utility
// Internal fallback when Intl.RelativeTimeFormat is unavailable (some RN runtimes)
function fallbackRelative(msDiff: number): string {
  const abs = Math.abs(msDiff);
  const sec = Math.round(abs / 1000);
  const min = Math.round(sec / 60);
  const hr = Math.round(min / 60);
  const day = Math.round(hr / 24);
  const fmt = (n: number, u: string) => {
    const v = Math.abs(n);
    const s = `${v} ${u}${v === 1 ? '' : 's'}`;
    return n < 0 ? `in ${s}` : `${s} ago`;
  };
  if (sec < 45) return fmt(Math.round(msDiff/1000)*-1, 'second');
  if (min < 45) return fmt(Math.round(msDiff/60000)*-1, 'minute');
  if (hr < 36) return fmt(Math.round(msDiff/3600000)*-1, 'hour');
  if (day < 30) return fmt(Math.round(msDiff/86400000)*-1, 'day');
  const month = Math.round(day / 30);
  if (month < 18) return fmt(Math.round(msDiff/(30*86400000))*-1, 'month');
  const year = Math.round(month / 12);
  return fmt(year*-1, 'year');
}

export function formatRelative(iso: string | number | Date, now: Date = new Date()): string {
  const date = iso instanceof Date ? iso : new Date(iso);
  if (isNaN(date.getTime())) return '';
  const diffMs = date.getTime() - now.getTime();
  const hasRTF = typeof Intl !== 'undefined' && (Intl as any).RelativeTimeFormat;
  if (!hasRTF) return fallbackRelative(-diffMs); // fallback expects past positive? normalize in helper
  try {
    const absMs = Math.abs(diffMs);
    const sec = Math.round(absMs / 1000);
    const min = Math.round(sec / 60);
    const hr = Math.round(min / 60);
    const day = Math.round(hr / 24);
    const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
    if (sec < 45) return rtf.format(Math.round(diffMs/1000), 'second');
    if (min < 45) return rtf.format(Math.round(diffMs/60000), 'minute');
    if (hr < 36) return rtf.format(Math.round(diffMs/3600000), 'hour');
    if (day < 30) return rtf.format(Math.round(diffMs/86400000), 'day');
    const month = Math.round(day / 30);
    if (month < 18) return rtf.format(Math.round(diffMs/(30*86400000)), 'month');
    const year = Math.round(month / 12);
    return rtf.format(year, 'year');
  } catch {
    return fallbackRelative(diffMs);
  }
}

export function formatAbsolute(iso: string | number | Date): string {
  const d = iso instanceof Date ? iso : new Date(iso);
  return d.toLocaleString();
}

// Backwards compat alias
export const formatRelativeTime = formatRelative;
