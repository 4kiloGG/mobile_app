import { formatEventTime } from '@/utils/datetime';
import { formatEventStatus } from '@/utils/relative-time';

const plain = (text: string) => text.replace(/\u202f/g, ' ');

test('shows when an event ends', () => {
  const sameDay = plain(formatEventTime('2027-01-02T16:00', '2027-01-02T18:30'));
  expect(sameDay).toMatch(/Jan 2.*4:00 PM – 6:30 PM$/);
  expect(plain(formatEventTime('2027-01-02T16:00', '2027-01-03T18:30'))).toMatch(/Jan 2.*4:00 PM – Jan 3.*6:30 PM$/);
  expect(plain(formatEventTime('2027-01-02T16:00', null))).toMatch(/4:00 PM$/);
});

test('says when an event is running', () => {
  const at = (time: string) => formatEventStatus('2027-01-02T16:00:00Z', '2027-01-02T18:00:00Z', new Date(`2027-01-02T${time}:00Z`));
  expect(at('16:05')).toBe('Happening now');
  expect(at('13:00')).toBe('in 3 hours');
  expect(at('19:00')).toBe('3 hours ago');
});
