import { describe, expect, it, vi } from 'vitest';
import {
  formatDateRange,
  formatPrice,
  formatShortDate,
  formatTimeRange,
  formatBlogDate,
  isEarlyBirdActive,
  spotsNotice,
} from './data';

describe('formatDateRange', () => {
  it('collapses same-month ranges to a single month name', () => {
    expect(
      formatDateRange(new Date('2026-09-14'), new Date('2026-09-21')),
    ).toBe('14–21 de septiembre de 2026');
  });

  it('spells out both months when the range crosses a month boundary', () => {
    expect(
      formatDateRange(new Date('2026-11-06'), new Date('2026-12-13')),
    ).toBe('6 de noviembre – 13 de diciembre de 2026');
  });

  it('shows a single date for one-day events', () => {
    expect(
      formatDateRange(new Date('2026-10-17'), new Date('2026-10-17')),
    ).toBe('17 de octubre de 2026');
  });

  it('includes both years when the range crosses a year boundary', () => {
    expect(
      formatDateRange(new Date('2026-12-10'), new Date('2027-02-15')),
    ).toBe('10 de diciembre de 2026 – 15 de febrero de 2027');
  });
});

describe('formatPrice', () => {
  it('formats CLP amounts with no decimal places', () => {
    expect(formatPrice(1380000, 'CLP')).toBe('$1.380.000');
  });
});

describe('formatTimeRange', () => {
  it('formats a range, a lone bound, or nothing', () => {
    expect(formatTimeRange('10:00', '20:00')).toBe('10:00 – 20:00 hrs');
    expect(formatTimeRange('10:00')).toBe('Desde las 10:00 hrs');
    expect(formatTimeRange(undefined, '20:00')).toBe('Hasta las 20:00 hrs');
    expect(formatTimeRange()).toBeUndefined();
  });
});

describe('formatShortDate', () => {
  it('formats a date as day and month only', () => {
    expect(formatShortDate(new Date('2026-09-08'))).toBe('8 de septiembre');
  });
});

describe('formatBlogDate', () => {
  it('formats a date with day, month, and year', () => {
    expect(formatBlogDate(new Date('2026-02-10'))).toBe(
      '10 de febrero de 2026',
    );
  });
});

describe('isEarlyBirdActive', () => {
  it('is active when the deadline is in the future', () => {
    vi.setSystemTime(new Date('2026-01-01'));
    expect(isEarlyBirdActive(new Date('2026-06-01'))).toBe(true);
    vi.useRealTimers();
  });

  it('is not active once the deadline has passed', () => {
    vi.setSystemTime(new Date('2026-06-03'));
    expect(isEarlyBirdActive(new Date('2026-06-01'))).toBe(false);
    vi.useRealTimers();
  });

  it.each([
    ['2026-12-13', '2026-12-14T02:59:00Z', '2026-12-14T03:00:00Z'], // UTC−3
    ['2026-07-10', '2026-07-11T03:59:00Z', '2026-07-11T04:00:00Z'], // UTC−4
  ])('deadline %s ends at midnight Chile time', (day, last, first) => {
    vi.setSystemTime(new Date(last));
    expect(isEarlyBirdActive(new Date(day))).toBe(true);
    vi.setSystemTime(new Date(first));
    expect(isEarlyBirdActive(new Date(day))).toBe(false);
    vi.useRealTimers();
  });
});

describe('spotsNotice', () => {
  it('only shows at 5 or fewer spots left, and when sold out', () => {
    expect(spotsNotice(undefined)).toBeUndefined();
    expect(spotsNotice(14)).toBeUndefined();
    expect(spotsNotice(6)).toBeUndefined();
    expect(spotsNotice(5)).toBe('Quedan 5 cupos');
    expect(spotsNotice(0)).toBe('Cupos agotados');
  });
});
