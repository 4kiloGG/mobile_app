// Date/time utilities for consistent ISO parsing & validation

export function isValidISODateTime(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  // Basic pattern YYYY-MM-DDTHH:MM (allow seconds + Z/offset)
  const isoPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+\-]\d{2}:?\d{2})?$/;
  if (!isoPattern.test(value)) return false;
  const d = new Date(value);
  return !isNaN(d.getTime());
}

export function toLocalISOString(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** "Jan 2, 4:00 PM – 6:00 PM", or both dates when the event ends on another day. */
export function formatEventTime(startsAt: string, endsAt?: string | null): string {
  const start = new Date(startsAt);
  const time: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' };
  const full: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', ...time };
  const from = start.toLocaleString([], full);
  const end = endsAt ? new Date(endsAt) : null;
  if (!end || isNaN(end.getTime())) return from;
  const sameDay = start.toDateString() === end.toDateString();
  return `${from} – ${sameDay ? end.toLocaleTimeString([], time) : end.toLocaleString([], full)}`;
}
