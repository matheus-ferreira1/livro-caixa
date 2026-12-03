import { describe, expect, test } from 'bun:test';
import { defaultReceiptDate, firstBusinessDayOf, isInitialMonth, isMonthBefore } from './month-dates';

describe('firstBusinessDayOf', () => {
  test('is the 1st when it falls on a weekday', () => {
    expect(firstBusinessDayOf('2026-12')).toBe('2026-12-01'); // Tuesday
  });

  test('skips a Saturday to the Monday', () => {
    expect(firstBusinessDayOf('2026-08')).toBe('2026-08-03');
  });

  test('skips a Sunday to the Monday', () => {
    expect(firstBusinessDayOf('2026-02')).toBe('2026-02-02');
  });

  test('ignores holidays', () => {
    expect(firstBusinessDayOf('2026-01')).toBe('2026-01-01'); // Thursday, New Year
  });
});

describe('defaultReceiptDate', () => {
  test('is the first business day of the month after the competência', () => {
    expect(defaultReceiptDate('2026-11')).toBe('2026-12-01');
  });

  test('crosses the year', () => {
    expect(defaultReceiptDate('2026-12')).toBe('2027-01-01');
  });

  test('follows a weekend start', () => {
    expect(defaultReceiptDate('2026-07')).toBe('2026-08-03');
  });
});

describe('isMonthBefore', () => {
  test('compares months across years', () => {
    expect(isMonthBefore('2025-12', '2026-01')).toBe(true);
    expect(isMonthBefore('2026-01', '2026-01')).toBe(false);
  });
});

describe('isInitialMonth', () => {
  test('counts the first N competências from the first, inclusive', () => {
    expect(isInitialMonth('2026-11', '2026-11', 2)).toBe(true);
    expect(isInitialMonth('2026-12', '2026-11', 2)).toBe(true);
    expect(isInitialMonth('2027-01', '2026-11', 2)).toBe(false);
  });

  test('is never initial with zero initial months', () => {
    expect(isInitialMonth('2026-11', '2026-11', 0)).toBe(false);
  });

  test('is not initial before the first competência', () => {
    expect(isInitialMonth('2026-10', '2026-11', 2)).toBe(false);
  });
});
