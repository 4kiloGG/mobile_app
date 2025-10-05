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
