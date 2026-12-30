import { test, expect } from '@playwright/test';
import {
  formatDay,
  formatTime,
  glensideNow,
  glensideToday,
  openStatus,
  openingTimes,
  type Hours,
} from '../../src/lib/hours';

// Shop hours (src/lib/hours.ts): the hours tables, structured data and
// "Open till 6pm" all come from these.

const hours: Hours = {
  mon: '',
  tue: '10:00-18:00',
  wed: '10:00-18:00',
  thu: '10:00-20:00',
  fri: '10:00-20:00',
  sat: '09:30-18:00',
  sun: '12:00-17:00',
};

test('reads a day as opening and closing times, blank as closed', () => {
  expect(openingTimes('10:00-18:00')).toEqual(['10:00', '18:00']);
  expect(openingTimes(' 07:00-21:30 ')).toEqual(['07:00', '21:30']);
  expect(openingTimes('')).toBeNull();
  expect(openingTimes(null)).toBeNull();
  expect(openingTimes(undefined)).toBeNull();
});

test('writes times the way people say them', () => {
  expect(formatTime('18:00')).toBe('6pm');
  expect(formatTime('09:30')).toBe('9:30am');
  expect(formatTime('12:00')).toBe('12pm');
  expect(formatTime('00:15')).toBe('12:15am');
  expect(formatDay('10:00-18:00')).toBe('10am – 6pm');
  expect(formatDay('')).toBe('Closed');
});

test('knows the day and time in Glenside, wherever the visitor is', () => {
  // 2026-12-12 is a Saturday. 20:00 UTC is 3pm in Glenside (EST, UTC-5).
  expect(glensideNow(new Date('2026-12-12T20:00:00Z'))).toEqual({ day: 'sat', minute: 15 * 60 });
  // 3am UTC on Sunday is still Saturday evening in Glenside.
  expect(glensideNow(new Date('2026-12-13T03:00:00Z'))).toEqual({ day: 'sat', minute: 22 * 60 });
  // Summer time (EDT, UTC-4).
  expect(glensideNow(new Date('2026-07-04T14:00:00Z'))).toEqual({ day: 'sat', minute: 10 * 60 });
});

test('says open till closing time, and closed outside hours', () => {
  const at = (iso: string) => openStatus(hours, new Date(iso));
  // Saturday 3pm.
  expect(at('2026-12-12T15:00:00-05:00')).toEqual({ open: true, text: 'Open till 6pm' });
  // Opening minute counts as open; closing minute doesn't.
  expect(at('2026-12-12T09:30:00-05:00').open).toBe(true);
  expect(at('2026-12-12T18:00:00-05:00')).toEqual({ open: false, text: 'Closed now' });
  expect(at('2026-12-12T09:29:00-05:00').open).toBe(false);
  // Monday is blank: closed all day.
  expect(at('2026-12-14T12:00:00-05:00')).toEqual({ open: false, text: 'Closed now' });
});

test("today's date in Glenside, as YYYY-MM-DD", () => {
  expect(glensideToday(new Date('2026-12-12T20:00:00Z'))).toBe('2026-12-12');
  // Just after midnight UTC is still the evening before in Glenside.
  expect(glensideToday(new Date('2026-12-13T02:00:00Z'))).toBe('2026-12-12');
});
