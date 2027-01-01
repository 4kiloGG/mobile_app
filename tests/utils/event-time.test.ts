import { formatEventTime } from '@/utils/datetime';

const plain = (text: string) => text.replace(/\u202f/g, ' ');

test('shows when an event ends', () => {
  const sameDay = plain(formatEventTime('2027-01-02T16:00', '2027-01-02T18:30'));
  expect(sameDay).toMatch(/Jan 2.*4:00 PM – 6:30 PM$/);
  expect(plain(formatEventTime('2027-01-02T16:00', '2027-01-03T18:30'))).toMatch(/Jan 2.*4:00 PM – Jan 3.*6:30 PM$/);
  expect(plain(formatEventTime('2027-01-02T16:00', null))).toMatch(/4:00 PM$/);
});
