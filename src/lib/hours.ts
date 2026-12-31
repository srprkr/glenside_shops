// Shop hours, as content stores them: one string per day, "10:00-18:00" in
// 24-hour Eastern time, or blank when closed (src/content.schema.ts). Used at
// build time for the hours tables and structured data, and in the visitor's
// browser for "Open till 6pm" (src/scripts/hours.ts), so no astro: imports.

export const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type Day = (typeof DAYS)[number];
export type Hours = Record<Day, string | null | undefined>;

export const DAY_LABELS: Record<Day, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export const DAY_NAMES: Record<Day, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

const TIME_ZONE = 'America/New_York';

/** A day's opening and closing times, like ["10:00", "18:00"], or null if closed. */
export function openingTimes(day: string | null | undefined): [string, string] | null {
  const match = day?.trim().match(/^(\d{2}:\d{2})-(\d{2}:\d{2})$/);
  return match ? [match[1], match[2]] : null;
}

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** "18:00" -> "6pm", "09:30" -> "9:30am". */
export function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''}${suffix}`;
}

/** A day's hours for the hours table: "10am – 6pm" or "Closed". */
export function formatDay(day: string | null | undefined): string {
  const times = openingTimes(day);
  return times ? `${formatTime(times[0])} – ${formatTime(times[1])}` : 'Closed';
}

/** The day and minute of the day in Glenside at a given moment. */
export function glensideNow(date: Date): { day: Day; minute: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE,
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return {
    day: parts.weekday.toLowerCase().slice(0, 3) as Day,
    minute: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

/** Whether a shop is open at a moment, and what to say: "Open till 6pm" or "Closed now". */
export function openStatus(hours: Hours, date: Date): { open: boolean; text: string } {
  const { day, minute } = glensideNow(date);
  const times = openingTimes(hours[day]);
  if (times && minute >= minutes(times[0]) && minute < minutes(times[1])) {
    return { open: true, text: `Open till ${formatTime(times[1])}` };
  }
  return { open: false, text: 'Closed now' };
}

/** Today's date in Glenside, "2026-12-08". */
export function glensideToday(date: Date): string {
  // en-CA writes dates as YYYY-MM-DD.
  return date.toLocaleDateString('en-CA', { timeZone: TIME_ZONE });
}
