import { formatCheckInRange, formatCheckInRule, formatCheckInStatus, formatMeeting } from '@/utils/class-times';

const phone = Intl.DateTimeFormat().resolvedOptions().timeZone;

it('writes the class time without seconds, and names the timezone only when it differs', () => {
  expect(formatMeeting({ meeting_day: 'friday', meeting_time: '18:00:00', timezone: phone })).toBe('Friday, 6:00 PM');
  expect(formatMeeting({ meeting_day: 'sunday', meeting_time: '00:05', timezone: 'Asia/Tokyo' })).toBe('Sunday, 12:05 AM (Asia/Tokyo)');
});

it('explains when check-in opens and closes', () => {
  expect(formatCheckInRule(0, 120)).toBe('Check-in opens when class starts and closes 120 min after the start');
  expect(formatCheckInRule(15, 60)).toBe('Check-in opens 15 min before class and closes 60 min after the start');
});

it('tells a class that has not started from one that is over', () => {
  const window = {
    window_open: false,
    window_starts_at: new Date(2027, 0, 8, 18, 0),
    window_ends_at: new Date(2027, 0, 8, 20, 0),
  };
  expect(formatCheckInStatus(window, new Date(2027, 0, 8, 12))).toBe('Check-in is not open yet');
  expect(formatCheckInStatus(window, new Date(2027, 0, 8, 21))).toBe('Check-in is closed');
  expect(formatCheckInStatus({ ...window, window_open: true })).toBe('Check-in is open now');
  expect(formatCheckInRange(window).replace(/\s/g, ' ')).toBe('Fri, Jan 8, 6:00 PM – 8:00 PM');
});
