import { describe, expect, test } from 'bun:test';
import { aCompanyMonth, aCompanyRevenue } from '../test/builders';
import { computeCompanyMonth, inssOf, dasOf, sumRevenue } from './month-computation';

const revenues = (...values: number[]) => values.map((valueCents) => aCompanyRevenue({ valueCents }));

describe('sumRevenue', () => {
  test('adds the revenue entries', () => {
    expect(sumRevenue(revenues(100_000, 250_050))).toBe(350_050);
  });

  test('is zero without entries', () => {
    expect(sumRevenue([])).toBe(0);
  });
});

describe('dasOf', () => {
  test('applies the rate in basis points to the revenue', () => {
    expect(dasOf(1_000_000, 600)).toBe(60_000);
  });

  test('rounds half up to the cent', () => {
    // 0,01% of 50,00 is 0,005: rounds up to one cent.
    expect(dasOf(5_000, 1)).toBe(1);
  });

  test('rounds below half down', () => {
    expect(dasOf(4_999, 1)).toBe(0);
  });

  test('is zero at a zero rate', () => {
    expect(dasOf(1_000_000, 0)).toBe(0);
  });

  test('keeps a 100% rate exact', () => {
    expect(dasOf(123_456, 10_000)).toBe(123_456);
  });
});

describe('inssOf', () => {
  test('is 11% of the gross pró-labore', () => {
    expect(inssOf(162_100)).toBe(17_831);
  });

  test('rounds half up', () => {
    // 11% of 0,50 is 0,055 cents: 5.5 rounds to 6.
    expect(inssOf(50)).toBe(6);
  });

  test('has no ceiling', () => {
    expect(inssOf(10_000_000)).toBe(1_100_000);
  });
});

describe('computeCompanyMonth', () => {
  const values = aCompanyMonth({ dasRateBps: 600, accountingCents: 30_000, proLaboreCents: 162_100 });

  test('computes the net pró-labore after INSS and IRRF', () => {
    const result = computeCompanyMonth({ ...values, irrfCents: 1_000 }, revenues(1_000_000));
    expect(result.inssCents).toBe(17_831);
    expect(result.netProLaboreCents).toBe(162_100 - 17_831 - 1_000);
  });

  test('pays dividends from what is left after DAS, fee and gross pró-labore', () => {
    const result = computeCompanyMonth(values, revenues(1_000_000));
    expect(result.revenueCents).toBe(1_000_000);
    expect(result.dasCents).toBe(60_000);
    expect(result.dividendsCents).toBe(1_000_000 - 60_000 - 30_000 - 162_100);
    expect(result.shortfallCents).toBe(0);
  });

  test('totals the net pró-labore and the dividends', () => {
    const result = computeCompanyMonth(values, revenues(1_000_000));
    expect(result.totalToPersonalCents).toBe(result.netProLaboreCents + result.dividendsCents);
  });

  test('has no dividends and no shortfall when the balance is exactly zero', () => {
    const result = computeCompanyMonth(
      aCompanyMonth({ dasRateBps: 0, accountingCents: 0, proLaboreCents: 100_000 }),
      revenues(100_000),
    );
    expect([result.dividendsCents, result.shortfallCents]).toEqual([0, 0]);
  });

  test('shows the shortfall instead of dividends when the balance is negative', () => {
    const result = computeCompanyMonth(values, revenues(100_000));
    expect(result.dividendsCents).toBe(0);
    expect(result.shortfallCents).toBe(6_000 + 30_000 + 162_100 - 100_000);
  });

  test('a month without revenue at the minimum pró-labore is a shortfall, with a payable net pró-labore', () => {
    const result = computeCompanyMonth(values, []);
    expect(result.revenueCents).toBe(0);
    expect(result.dasCents).toBe(0);
    expect(result.shortfallCents).toBe(30_000 + 162_100);
    expect(result.dividendsCents).toBe(0);
    expect(result.totalToPersonalCents).toBe(162_100 - 17_831);
  });

  test('rounds each figure on its own', () => {
    const result = computeCompanyMonth(
      aCompanyMonth({ dasRateBps: 1, accountingCents: 0, proLaboreCents: 0 }),
      revenues(5_000),
    );
    expect(result.dasCents).toBe(1);
    expect(result.dividendsCents).toBe(4_999);
  });
});

describe('computeCompanyMonth with IRRF', () => {
  test('a typed IRRF lowers the net pró-labore and leaves dividends and shortfall alone', () => {
    const base = aCompanyMonth({ dasRateBps: 600, accountingCents: 30_000, proLaboreCents: 162_100 });
    const without = computeCompanyMonth({ ...base, irrfCents: 0 }, revenues(1_000_000));
    const withIrrf = computeCompanyMonth({ ...base, irrfCents: 5_000 }, revenues(1_000_000));
    expect(withIrrf.netProLaboreCents).toBe(without.netProLaboreCents - 5_000);
    expect(withIrrf.dividendsCents).toBe(without.dividendsCents);
    expect(withIrrf.shortfallCents).toBe(without.shortfallCents);
    expect(withIrrf.totalToPersonalCents).toBe(without.totalToPersonalCents - 5_000);
  });
});
