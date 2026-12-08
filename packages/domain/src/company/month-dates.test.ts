import { describe, expect, test } from 'bun:test';
import { isInitialMonth, isMonthBefore } from './month-dates';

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
