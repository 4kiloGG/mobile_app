// Class times as people read them: "Friday, 6:00 PM" and "Fri, Jan 8, 6:00 PM – 8:00 PM".

const phoneTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const time = (d: Date) => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const day = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

interface Meeting {
  meeting_day: string;
  meeting_time: string;
  timezone: string;
}

/** The class's own clock. The timezone is named only when the phone is in a different one. */
export function formatMeeting({ meeting_day, meeting_time, timezone }: Meeting): string {
  const [hour, minute] = meeting_time.split(':').map(Number);
  const clock = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
  const weekday = meeting_day.charAt(0).toUpperCase() + meeting_day.slice(1);
  return `${weekday}, ${clock}${timezone === phoneTimezone() ? '' : ` (${timezone})`}`;
}

/** When students can scan, in words. */
export function formatCheckInRule(releaseOffsetMinutes: number, windowMinutes: number): string {
  const opens = releaseOffsetMinutes > 0 ? `${releaseOffsetMinutes} min before class` : 'when class starts';
  return `Check-in opens ${opens} and closes ${windowMinutes} min after the start`;
}

interface CheckInWindow {
  window_open: boolean;
  window_starts_at: Date;
  window_ends_at: Date;
}

export function formatCheckInStatus(window: CheckInWindow, now: Date = new Date()): string {
  if (window.window_open) return 'Check-in is open now';
  return window.window_starts_at > now ? 'Check-in is not open yet' : 'Check-in is closed';
}

/** In the phone's own time. */
export function formatCheckInRange({ window_starts_at: start, window_ends_at: end }: CheckInWindow): string {
  const sameDay = start.toDateString() === end.toDateString();
  return `${day(start)}, ${time(start)} – ${sameDay ? '' : `${day(end)}, `}${time(end)}`;
}
