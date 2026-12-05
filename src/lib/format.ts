// Pure formatting helpers and the EventSummary shape, kept free of
// `astro:content` imports so browser code (the /admin panel's live preview,
// Vue components) can use them too. data.ts re-exports everything here.

// Content dates are bare "YYYY-MM-DD" strings, which JavaScript parses as
// UTC midnight. Formatting them in the machine's local zone shifted every
// date a day early on any build west of UTC (e.g. Chile, UTC−3) — so all
// date formatting reads them back in UTC, where they were created.
const UTC = { timeZone: 'UTC' } as const;

// "10:00 – 20:00 hrs" from optional "HH:MM" strings; undefined when neither is set.
export function formatTimeRange(
  start?: string,
  end?: string,
): string | undefined {
  if (start && end) return `${start} – ${end} hrs`;
  if (start) return `Desde las ${start} hrs`;
  if (end) return `Hasta las ${end} hrs`;
  return undefined;
}

export function formatDateRange(start: Date, end: Date): string {
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const sameMonth = sameYear && start.getUTCMonth() === end.getUTCMonth();

  // One-day events (workshops) would otherwise read "17–17 de octubre".
  if (sameMonth && start.getUTCDate() === end.getUTCDate()) {
    return formatBlogDate(start);
  }

  // Intl.DateTimeFormat refuses to format day+year without month (it falls
  // back to a disambiguated string), so the same-month case is built by
  // hand instead of asking it for just the end day and year.
  if (sameMonth) {
    const month = new Intl.DateTimeFormat('es-CL', {
      ...UTC,
      month: 'long',
    }).format(start);
    return `${start.getUTCDate()}–${end.getUTCDate()} de ${month} de ${end.getUTCFullYear()}`;
  }

  const startFmt = new Intl.DateTimeFormat('es-CL', {
    ...UTC,
    month: 'long',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(start);
  const endFmt = new Intl.DateTimeFormat('es-CL', {
    ...UTC,
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(end);
  return `${startFmt} – ${endFmt}`;
}

export function formatPrice(price: number, currency: string): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatShortDate(date: Date): string {
  return new Intl.DateTimeFormat('es-CL', {
    ...UTC,
    month: 'long',
    day: 'numeric',
  }).format(date);
}

// Blog post dates carry the year (unlike formatShortDate's event-deadline
// use, which is always near-term) since a post's publish date stays
// meaningful — and visible — long after the year it was written in.
export function formatBlogDate(date: Date): string {
  return new Intl.DateTimeFormat('es-CL', {
    ...UTC,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function santiagoOffsetMs(at: number): number {
  const name = new Intl.DateTimeFormat('en', {
    timeZone: 'America/Santiago',
    timeZoneName: 'longOffset',
  })
    .formatToParts(at)
    .find((p) => p.type === 'timeZoneName')!.value; // "GMT-03:00"
  const [, sign, h, m] = name.match(/([+-])(\d\d):(\d\d)/)!;
  return (sign === '-' ? -1 : 1) * (Number(h) * 60 + Number(m)) * 60000;
}

// Early bird pricing stops being valid — and stops being advertised — once
// its deadline passes, so every early-bird display checks this first rather
// than trusting the price fields alone.
// The deadline day is inclusive: it ends at midnight Chile time, not UTC.
export function isEarlyBirdActive(deadline: Date | undefined): boolean {
  if (deadline === undefined) return false;
  const nextMidnight = deadline.getTime() + 86400000; // as if it were UTC
  const guess = nextMidnight - santiagoOffsetMs(nextMidnight);
  return Date.now() < nextMidnight - santiagoOffsetMs(guess);
}

// Remaining capacity, clamped at 0; undefined when the event has no capacity set.
export function spotsLeft(spots?: number, sold = 0): number | undefined {
  return spots === undefined ? undefined : Math.max(0, spots - sold);
}

export function spotsLabel(remaining?: number): string | undefined {
  if (remaining === undefined) return undefined;
  if (remaining === 0) return 'Cupos agotados';
  return remaining === 1 ? 'Queda 1 cupo' : `Quedan ${remaining} cupos`;
}

// Only nudge about spots once they're running low.
export const SPOTS_LEFT_THRESHOLD = 5;

export function spotsNotice(remaining?: number): string | undefined {
  return remaining !== undefined && remaining <= SPOTS_LEFT_THRESHOLD
    ? spotsLabel(remaining)
    : undefined;
}

// The plain, pre-formatted shape EventCard.vue actually renders. Vue
// components can't take the raw EventEntry (its image is Astro-specific
// ImageMetadata, and re-formatting dates/currency per render isn't worth
// duplicating in every framework) — pages map to this shape once, here,
// rather than each repeating the same six fields inline.
export interface EventSummary {
  id: string;
  title: string;
  summary: string;
  location: string;
  startDateLabel: string;
  earlyBirdPrice: number;
  earlyBirdActive: boolean;
  earlyBirdDeadlineLabel: string;
  price: number;
  couplePrice?: number;
  earlyBirdCouplePrice?: number;
  spotsRemaining?: number;
  currency: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
  tags: string[];
}

// Like getAllEvents(), the single read path for posts — unpublished ones
// are filtered here, so their pages, the RSS feed and adjacent-post links
// all drop them at once.
