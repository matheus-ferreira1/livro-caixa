import { describe, expect, test } from 'bun:test';
import { legalFatorR } from './fator-r-legal';
import type { MonthTotals } from './fator-r';

const totals = (month: string, revenueCents: number, proLaboreCents: number): MonthTotals => ({
  month,
  revenueCents,
  proLaboreCents,
});

describe('legalFatorR', () => {
  test('the month value looks at the 12 months before it, never at the month itself', () => {
    const history = [totals('2026-11', 0, 162_100), totals('2026-12', 775_320, 162_100)];
    const result = legalFatorR('2027-01', history, '2026-11');
    // 324.200 / 775.320 = 41,8%
    expect(result.monthBps).toBe(4_181);
  });

  test('the projection is the Fator R of the next month: M-11 to M', () => {
    const history = [
      totals('2026-11', 0, 162_100),
      totals('2026-12', 775_320, 162_100),
      totals('2027-01', 775_320, 162_100),
    ];
    const result = legalFatorR('2027-01', history, '2026-11');
    expect(result.projectedBps).toBe(Math.round((486_300 * 10_000) / 1_550_640));
  });

  test('both are null while there is no revenue in the window, and no target is judged', () => {
    const result = legalFatorR('2026-11', [totals('2026-11', 0, 162_100)], '2026-11');
    expect(result).toEqual({ monthBps: null, projectedBps: null, met: null });
  });

  test('the target follows the month value when it exists', () => {
    const history = [totals('2026-11', 100_000, 28_000), totals('2026-12', 100_000, 28_000)];
    expect(legalFatorR('2026-12', history, '2026-11').met).toBe(true);
    const below = [totals('2026-11', 100_000, 27_999), totals('2026-12', 100_000, 28_000)];
    expect(legalFatorR('2026-12', below, '2026-11').met).toBe(false);
  });

  test('without the month value, the target follows the projection', () => {
    const history = [totals('2026-11', 100_000, 30_000)];
    const result = legalFatorR('2026-11', history, '2026-11');
    expect(result.monthBps).toBeNull();
    expect(result.projectedBps).toBe(3_000);
    expect(result.met).toBe(true);
  });

  test('months before the first competência count as nothing', () => {
    const history = [totals('2026-10', 1_000_000, 0), totals('2026-11', 100_000, 28_000)];
    expect(legalFatorR('2026-12', history, '2026-11').monthBps).toBe(2_800);
  });

  test('a window older than 12 months drops the oldest month', () => {
    const history = [totals('2026-01', 100_000, 0), totals('2027-01', 100_000, 50_000)];
    expect(legalFatorR('2027-02', history, '2026-01').monthBps).toBe(5_000);
  });
});
