// Events, as content stores them (src/content.schema.ts). No astro: imports,
// so the unit tests can load this.

export interface GuideEvent {
  date: string; // YYYY-MM-DD
}

/**
 * Events on or after `today` (YYYY-MM-DD), soonest first, at most `limit`.
 * Worked out at build time, so a daily rebuild drops past ones (README).
 */
export function upcoming<T extends GuideEvent>(events: T[], today: string, limit = 3): T[] {
  return events
    .filter((event) => event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, limit);
}

/** "2026-12-12" -> "Sat, Dec 12". Noon, so no time zone moves it a day. */
export function formatEventDate(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}
