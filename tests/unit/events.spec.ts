import { test, expect } from '@playwright/test';
import { formatEventDate, upcoming } from '../../src/lib/events';

// Events (src/lib/events.ts): only upcoming ones show, soonest first.

const events = [
  { title: 'Story time', date: '2026-12-19' },
  { title: 'First Friday', date: '2026-12-04' },
  { title: 'Christmas in the Village', date: '2026-12-12' },
  { title: 'New year', date: '2027-01-08' },
];

test('keeps today and later, soonest first, three at most', () => {
  expect(upcoming(events, '2026-12-12').map((e) => e.title)).toEqual([
    'Christmas in the Village',
    'Story time',
    'New year',
  ]);
  expect(upcoming(events, '2026-12-01').map((e) => e.title)).toEqual([
    'First Friday',
    'Christmas in the Village',
    'Story time',
  ]);
  expect(upcoming(events, '2026-12-01', 1)).toHaveLength(1);
  expect(upcoming(events, '2027-02-01')).toEqual([]);
});

test('writes dates as "Sat, Dec 12", the same day in every time zone', () => {
  expect(formatEventDate('2026-12-12')).toBe('Sat, Dec 12');
  expect(formatEventDate('2027-01-01')).toBe('Fri, Jan 1');
});
