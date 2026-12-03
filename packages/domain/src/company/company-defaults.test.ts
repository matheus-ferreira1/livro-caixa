import { describe, expect, test } from 'bun:test';
import { aCompanyMonth, aCompanyRevenue, aCompanySettings } from '../test/builders';
import { monthTotalsOf, unsavedMonthDefaults } from './company-defaults';

describe('monthTotalsOf', () => {
  test('pairs each stored month with the sum of its revenue entries', () => {
    const months = [aCompanyMonth({ month: '2026-11', proLaboreCents: 162_100 })];
    const revenues = [
      aCompanyRevenue({ month: '2026-11', valueCents: 100 }),
      aCompanyRevenue({ month: '2026-11', valueCents: 50 }),
    ];
    expect(monthTotalsOf(months, revenues)).toEqual([
      { month: '2026-11', revenueCents: 150, proLaboreCents: 162_100 },
    ]);
  });

  test('keeps a stored month without revenue at zero revenue', () => {
    expect(monthTotalsOf([aCompanyMonth()], [])[0]?.revenueCents).toBe(0);
  });

  test('keeps revenue of a month that has no stored values yet, with no pró-labore', () => {
    const revenues = [aCompanyRevenue({ month: '2026-12', valueCents: 70 })];
    expect(monthTotalsOf([], revenues)).toEqual([{ month: '2026-12', revenueCents: 70, proLaboreCents: 0 }]);
  });
});

describe('unsavedMonthDefaults', () => {
  const settings = aCompanySettings({ dasRateBps: 450, accountingCents: 25_000, minimumWageCents: 162_100 });

  test('takes the rate and the fee from the settings', () => {
    const defaults = unsavedMonthDefaults('2026-11', settings, []);
    expect([defaults.dasRateBps, defaults.accountingCents]).toEqual([450, 25_000]);
  });

  test('prefills the suggested pró-labore', () => {
    expect(unsavedMonthDefaults('2026-11', settings, []).proLaboreCents).toBe(162_100);
  });

  test('has no IRRF, the default receipt date and nothing confirmed or generated', () => {
    expect(unsavedMonthDefaults('2026-11', settings, [])).toMatchObject({
      month: '2026-11',
      irrfCents: 0,
      receiptDate: '2026-12-01',
      dasConfirmed: false,
      inssConfirmed: false,
      irrfConfirmed: false,
      accountingConfirmed: false,
      generatedAt: null,
    });
  });

  test('suggests from the Fator R after the initial months', () => {
    const history = [{ month: '2027-01', revenueCents: 2_000_000, proLaboreCents: 0 }];
    expect(unsavedMonthDefaults('2027-01', settings, history).proLaboreCents).toBe(560_000);
  });
});
