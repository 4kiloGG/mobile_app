type Unit = 'second' | 'minute' | 'hour' | 'day' | 'month' | 'year';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

/** A signed count in the unit that reads best: negative is past, positive is future. */
function toUnit(diffMs: number): [number, Unit] {
  const abs = Math.abs(diffMs);
  if (abs < 45 * SECOND) return [Math.round(diffMs / SECOND), 'second'];
  if (abs < 45 * MINUTE) return [Math.round(diffMs / MINUTE), 'minute'];
  if (abs < 36 * HOUR) return [Math.round(diffMs / HOUR), 'hour'];
  if (abs < 30 * DAY) return [Math.round(diffMs / DAY), 'day'];
  if (abs < 18 * MONTH) return [Math.round(diffMs / MONTH), 'month'];
  return [Math.round(diffMs / YEAR), 'year'];
}

/** For runtimes without Intl.RelativeTimeFormat, which includes some Android builds. */
function formatWithoutIntl(count: number, unit: Unit): string {
  if (count === 0) return 'now';
  const amount = `${Math.abs(count)} ${unit}${Math.abs(count) === 1 ? '' : 's'}`;
  return count > 0 ? `in ${amount}` : `${amount} ago`;
}

export function formatRelative(iso: string | number | Date, now: Date = new Date()): string {
  const date = iso instanceof Date ? iso : new Date(iso);
  if (isNaN(date.getTime())) return '';
  const [count, unit] = toUnit(date.getTime() - now.getTime());
  if (typeof Intl === 'undefined' || !Intl.RelativeTimeFormat) return formatWithoutIntl(count, unit);
  try {
    return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(count, unit);
  } catch {
    return formatWithoutIntl(count, unit);
  }
}

export function formatAbsolute(iso: string | number | Date): string {
  const d = iso instanceof Date ? iso : new Date(iso);
  return d.toLocaleString();
}

// Backwards compat alias
export const formatRelativeTime = formatRelative;

/** When an event starts, or that it is running: "in 2 days", "Happening now", "3 hours ago". */
export function formatEventStatus(startsAt: string, endsAt?: string | null, now: Date = new Date()): string {
  const running = endsAt && new Date(startsAt) <= now && now < new Date(endsAt);
  return running ? 'Happening now' : formatRelative(startsAt, now);
}
