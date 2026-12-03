import { describe, expect, test } from 'bun:test';
import { FATOR_R_TARGET_PERCENT, computeFatorR, suggestProLabore, type MonthTotals } from './fator-r';

const totals = (month: string, revenueCents: number, proLaboreCents: number): MonthTotals => ({
  month,
  revenueCents,
  proLaboreCents,
});

describe('computeFatorR', () => {
  test('is the accumulated pró-labore over the accumulated revenue of M−11..M', () => {
    const result = computeFatorR('2026-12', [
      totals('2026-11', 100_000, 20_000),
      totals('2026-12', 100_000, 10_000),
    ]);
    expect(result.ratio).toBe(0.15);
    expect(result.proLaboreCents).toBe(30_000);
    expect(result.revenueCents).toBe(200_000);
  });

  test('has no ratio when the revenue sum is zero', () => {
    const result = computeFatorR('2026-11', [totals('2026-11', 0, 162_100)]);
    expect(result.ratio).toBeNull();
    expect(result.met).toBe(false);
  });

  test('ignores months outside the window', () => {
    const result = computeFatorR('2026-12', [
      totals('2025-12', 1_000_000, 0),
      totals('2026-01', 100_000, 28_000),
      totals('2027-01', 1_000_000, 0),
    ]);
    expect(result.revenueCents).toBe(100_000);
  });

  test('includes both ends of the window', () => {
    const result = computeFatorR('2026-12', [totals('2026-01', 100, 0), totals('2026-12', 100, 0)]);
    expect(result.revenueCents).toBe(200);
  });

  test('uses only the months that exist when there are fewer than twelve', () => {
    const result = computeFatorR('2026-12', [totals('2026-11', 100_000, 28_000)]);
    expect(result.ratio).toBe(0.28);
  });

  test('meets the target exactly at 28%', () => {
    expect(computeFatorR('2026-11', [totals('2026-11', 100_000, 28_000)]).met).toBe(true);
  });

  test('is below the target one cent short of 28%', () => {
    expect(computeFatorR('2026-11', [totals('2026-11', 100_000, 27_999)]).met).toBe(false);
  });

  test('exposes the target as a constant', () => {
    expect(FATOR_R_TARGET_PERCENT).toBe(28);
  });
});

describe('suggestProLabore', () => {
  const options = { firstMonth: '2026-11', minimumWageCents: 162_100, initialMonths: 2 };

  test('is the minimum wage within the initial months', () => {
    expect(
      suggestProLabore({ month: '2026-12', history: [totals('2026-12', 99_999_999, 0)], ...options }),
    ).toEqual({
      cents: 162_100,
      reason: 'initialMonths',
    });
  });

  test('is the minimum wage in the first month with no revenue', () => {
    expect(suggestProLabore({ month: '2026-11', history: [], ...options }).cents).toBe(162_100);
  });

  test('keeps the accumulated Fator R at 28% after the initial months', () => {
    const history = [
      totals('2026-11', 0, 162_100),
      totals('2026-12', 0, 162_100),
      totals('2027-01', 2_000_000, 0),
    ];
    // 28% of 20.000,00 = 5.600,00; minus the 2 x 1.621,00 already paid.
    expect(suggestProLabore({ month: '2027-01', history, ...options })).toEqual({
      cents: 560_000 - 324_200,
      reason: 'fatorR',
    });
  });

  test('does not count the pró-labore of the month itself', () => {
    const history = [totals('2027-01', 2_000_000, 999_999)];
    expect(suggestProLabore({ month: '2027-01', history, ...options }).cents).toBe(560_000);
  });

  test('never goes below the minimum wage', () => {
    const history = [totals('2027-01', 100_000, 0)];
    expect(suggestProLabore({ month: '2027-01', history, ...options })).toEqual({
      cents: 162_100,
      reason: 'minimumWage',
    });
  });

  test('rounds a fractional need up to the cent', () => {
    // 28% of 0,01 over 100 is 0,0028 cents -> ceil 1, floored by a minimum of 0.
    const history = [totals('2027-01', 1, 0)];
    expect(
      suggestProLabore({
        month: '2027-01',
        history,
        firstMonth: '2026-11',
        minimumWageCents: 0,
        initialMonths: 0,
      }).cents,
    ).toBe(1);
  });

  test('is only the minimum wage with zero initial months and no revenue', () => {
    expect(suggestProLabore({ month: '2026-11', history: [], ...options, initialMonths: 0 }).cents).toBe(
      162_100,
    );
  });

  test('only sums the window M−11..M−1 for the pró-labore already paid', () => {
    const history = [totals('2026-01', 0, 1_000_000), totals('2027-01', 2_000_000, 0)];
    // 2026-01 is outside 2027-01's window (starts 2026-02), so nothing was paid inside it.
    expect(suggestProLabore({ month: '2027-01', history, ...options }).cents).toBe(560_000);
  });
});
